'use strict';

const ROOM_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const IMAGE_ID = /^sha256:[a-f0-9]{64}$/;
const JOB = 'workspace-check';

// This builds argv only. The host must independently resolve the current room
// from an authenticated principal and enforce pause, cancellation, admission
// limits and output bounds. A browser/MCP caller cannot supply room or image.
// Only for reviewed fixed workers on a verified rootless cgroups-v2 host.
function planHearthavenSandbox({ authorizedRoom, imageId, operation } = {}) {
  if (authorizedRoom?.status !== 'active' || typeof authorizedRoom.roomId !== 'string' || !ROOM_ID.test(authorizedRoom.roomId))
    throw new Error('Active server room required');
  if (typeof imageId !== 'string' || !IMAGE_ID.test(imageId))
    throw new Error('Locally pinned worker image required');
  if (operation !== JOB) throw new Error('Unsupported sandbox operation');
  const roomId = authorizedRoom.roomId;
  return Object.freeze({
    roomId,
    operation,
    // No host binds or persistence inside the container. The room's durable
    // state belongs to its separate server store, not to the execution worker.
    argv: Object.freeze([
      'run', '--rm', '--interactive', '--pull=never', '--name=wg-room-' + roomId,
      '--network=none', '--ipc=private', '--pid=private', '--uts=private',
      '--user=65532:65532', '--read-only', '--read-only-tmpfs=false',
      '--tmpfs=/scratch:rw,noexec,nosuid,nodev,size=16m,mode=1777',
      '--workdir=/scratch', '--cap-drop=ALL', '--security-opt=no-new-privileges',
      '--unsetenv-all', '--http-proxy=false', '--log-driver=none',
      '--pids-limit=32', '--memory=128m', '--memory-swap=128m', '--cpus=0.5', '--timeout=15',
      '--entrypoint=/usr/local/bin/hearthaven-worker', imageId, JOB,
    ]),
  });
}

module.exports = { planHearthavenSandbox };
