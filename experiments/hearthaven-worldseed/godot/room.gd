extends Node3D
var chair: Node3D
var camera: Camera3D
var status: Label
var revision := 0
var busy := false
var pending := Vector3.ZERO
var in_flight := Vector3.ZERO
var connected := false
var key := OS.get_environment("WORLDSEED_KEY")
var http: HTTPRequest
func block(parent: Node3D, pos: Vector3, dimensions: Vector3, colour: Color):
	var mesh := MeshInstance3D.new()
	var shape := BoxMesh.new()
	shape.size = dimensions
	mesh.mesh = shape
	var material := StandardMaterial3D.new()
	material.albedo_color = colour
	mesh.material_override = material
	parent.add_child(mesh)
	mesh.position = pos
func _ready():
	block(self, Vector3(0,-0.1,0), Vector3(10,0.2,8), Color("#574333"))
	block(self, Vector3(0,1.5,-4), Vector3(10,3,0.2), Color("#887b69"))
	chair = Node3D.new()
	add_child(chair)
	block(chair, Vector3(0,0.5,0), Vector3(0.8,0.15,0.8), Color("#ad7445"))
	block(chair, Vector3(0,1,-0.35), Vector3(0.8,0.9,0.15), Color("#ad7445"))
	for x in [-0.3,0.3]:
		for z in [-0.3,0.3]:
			block(chair,Vector3(x,0.23,z),Vector3(0.12,0.46,0.12),Color("#754629"))
	var light := DirectionalLight3D.new()
	add_child(light)
	light.rotation_degrees = Vector3(-55,-25,0)
	camera = Camera3D.new()
	add_child(camera)
	camera.position = Vector3(5,4,7)
	camera.look_at(Vector3(0,0.5,0))
	camera.current = true
	var ui := CanvasLayer.new()
	add_child(ui)
	var panel := VBoxContainer.new()
	ui.add_child(panel)
	panel.position = Vector2(20,20)
	status = Label.new()
	panel.add_child(status)
	for pair in [["Left",Vector3(-0.5,0,0)],["Right",Vector3(0.5,0,0)],["Forward",Vector3(0,0,-0.5)],["Back",Vector3(0,0,0.5)]]:
		var button := Button.new()
		button.text = pair[0]
		button.custom_minimum_size = Vector2(130,48)
		panel.add_child(button)
		var delta: Vector3 = pair[1]
		button.pressed.connect(func(): move_chair(delta))
	http = HTTPRequest.new()
	add_child(http)
	http.request_completed.connect(receive)
	var timer := Timer.new()
	add_child(timer)
	timer.wait_time = 1
	timer.timeout.connect(refresh)
	timer.start()
	refresh()
func refresh():
	if busy: return
	busy = true
	if not connected: status.text = "Connecting to Worldseed..."
	if http.request("http://127.0.0.1:8765/world") != OK:
		busy = false
func move_chair(delta: Vector3):
	pending += delta
	send_pending()
func send_pending():
	if busy or not connected or pending == Vector3.ZERO: return
	var p := chair.position + pending
	in_flight = pending
	pending = Vector3.ZERO
	busy = true
	var body := JSON.stringify({"position":[p.x,p.y,p.z],"revision":revision})
	var headers := ["Content-Type: application/json","X-Worldseed-Key: " + key]
	if http.request("http://127.0.0.1:8765/move",headers,HTTPClient.METHOD_POST,body) != OK:
		busy = false
		connected = false
func receive(result: int, code: int, _headers: PackedStringArray, body: PackedByteArray):
	busy = false
	var sent := in_flight
	in_flight = Vector3.ZERO
	if result != HTTPRequest.RESULT_SUCCESS:
		connected = false
		status.text = "World unavailable"
		return
	if code == 401:
		pending = Vector3.ZERO
		status.text = "The chair stays put: this visitor has no key"
		return
	if code != 200:
		# Refused, so nothing moved: keep the taps and try again after the next refresh.
		pending += sent
		connected = false
		return
	var data = JSON.parse_string(body.get_string_from_utf8())
	if not data is Dictionary: return
	var p = data.objects.chair
	chair.position = Vector3(p[0],p[1],p[2])
	revision = int(data.revision)
	connected = true
	if not status.text.begins_with("The chair stays put"): status.text = "Hearthaven | revision %d" % revision
	send_pending()
