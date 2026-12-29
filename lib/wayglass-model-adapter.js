/** Provider-independent operations implemented here for the existing Ollama host. */
export function createOllamaModelAdapter({endpoint='http://127.0.0.1:11434/api/chat',fetchImpl=globalThis.fetch,computeMode='auto'}={}){
  if(typeof fetchImpl!=='function')throw new TypeError('fetch implementation required');
  if(!['auto','cpu'].includes(computeMode))throw new TypeError('Unknown compute mode');
  const chatUrl=new URL(endpoint);
  if(!chatUrl.pathname.endsWith('/api/chat'))throw new TypeError('Ollama chat endpoint required');
  const apiBase=new URL(chatUrl);apiBase.pathname=chatUrl.pathname.slice(0,-4);
  const apiUrl=name=>new URL(name,apiBase).href;
  const request=async(path,{method='GET',body,signal}={})=>{
    const response=await fetchImpl(apiUrl(path),{method,headers:body?{'content-type':'application/json'}:undefined,
      body:body?JSON.stringify(body):undefined,signal});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||`Ollama ${path} failed: HTTP ${response.status}`);
    return data;
  };
  const options={...(computeMode==='cpu'?{num_gpu:0,num_ctx:2048}:{})};
  const modelName=route=>{
    const name=typeof route?.model==='function'?route.model():route?.model;
    if(typeof name!=='string'||!name.trim())throw new TypeError('Model route required');
    return name;
  };
  const adapter={
    provider:'ollama',compute_mode:computeMode,
    async discover_models(){return (await request('tags')).models||[];},
    async inspect_model({route,signal}){
      const id=modelName(route);
      const [show,tags]=await Promise.all([request('show',{method:'POST',body:{model:id},signal}),request('tags',{signal})]);
      const listed=(tags.models||[]).find(item=>item.name===id||item.model===id)||{};
      const info=show.model_info||{};
      const architecture=info['general.architecture']||show.details?.family||null;
      return Object.freeze({
        identifier:id,version:listed.digest||null,architecture,
        parameter_count:info['general.parameter_count']||null,
        quantization:show.details?.quantization_level||null,
        context_capacity:architecture?info[`${architecture}.context_length`]||null:null,
        modalities:Object.freeze({text:(show.capabilities||[]).includes('completion'),
          image:(show.capabilities||[]).includes('vision'),audio:(show.capabilities||[]).includes('audio')}),
        tool_capabilities:Object.freeze({function_calls:(show.capabilities||[]).includes('tools')}),
        runtime_compatibility:Object.freeze({provider:'ollama',format:show.details?.format||null,
          runner:show.details?.runner||null}),
        licensing:info['general.license']||null,
        resource_estimates:Object.freeze({weight_bytes:listed.size||null,running_bytes:null}),
        capabilities:show.capabilities||[],
      });
    },
    async load_model({route,keep_alive='5m',signal}){
      return request('generate',{method:'POST',body:{model:modelName(route),prompt:'',stream:false,keep_alive,options},signal});
    },
    async unload_model({route,signal}){
      return request('generate',{method:'POST',body:{model:modelName(route),prompt:'',stream:false,keep_alive:'0'},signal});
    },
    async generate({route,messages,signal,tools=[],maxOutputTokens=512,think=false}={}){
      if(!Array.isArray(messages)||!messages.length)throw new TypeError('Messages required');
      const data=await request('chat',{method:'POST',body:{model:modelName(route),messages,stream:false,think,
        ...(tools.length?{tools}:{}),options:{...options,num_predict:maxOutputTokens}},signal});
      const calls=data.message?.tool_calls||[];
      if(calls.length>1)throw new Error('Multiple tool proposals require separate validation');
      const common={output:data.message?.content||'',returned_model:data.model||null,stop_reason:data.done_reason||null,
        usage:{prompt_tokens:data.prompt_eval_count??null,completion_tokens:data.eval_count??null}};
      if(!calls.length)return {kind:'message',...common};
      const call=calls[0].function||{};
      const args=typeof call.arguments==='string'?JSON.parse(call.arguments):call.arguments;
      if(!call.name||!args||typeof args!=='object'||Array.isArray(args))throw new TypeError('Invalid Ollama tool proposal');
      return {kind:'tool_intent',tool_id:call.name,arguments:args,...common};
    },
    async *stream_generate({route,messages,signal,maxOutputTokens=512,think=false}={}){
      if(!Array.isArray(messages)||!messages.length)throw new TypeError('Messages required');
      const response=await fetchImpl(apiUrl('chat'),{method:'POST',headers:{'content-type':'application/json'},signal,
        body:JSON.stringify({model:modelName(route),messages,stream:true,think,options:{...options,num_predict:maxOutputTokens}})});
      if(!response.ok)throw new Error(`Ollama stream failed: HTTP ${response.status}`);
      let pending='';
      const decoder=new TextDecoder();
      for await(const chunk of response.body){
        pending+=decoder.decode(chunk,{stream:true});
        let newline;
        while((newline=pending.indexOf('\n'))!==-1){
          const line=pending.slice(0,newline).trim();pending=pending.slice(newline+1);
          if(line){const data=JSON.parse(line);yield {type:data.done?'done':'delta',content:data.message?.content||'',
            returned_model:data.model||null,usage:data.done?{prompt_tokens:data.prompt_eval_count??null,
              completion_tokens:data.eval_count??null}:null};}
        }
      }
      pending+=decoder.decode();
      if(pending.trim())throw new Error('Incomplete Ollama stream frame');
    },
    cancel_generation(controller){if(typeof controller?.abort!=='function')throw new TypeError('AbortController required');controller.abort();},
    async health_check(){return request('version');},
    async inspect_capabilities({route,signal}){return (await adapter.inspect_model({route,signal})).capabilities;},
    async report_resource_usage(){return (await request('ps')).models||[];},
  };
  return Object.freeze(adapter);
}
