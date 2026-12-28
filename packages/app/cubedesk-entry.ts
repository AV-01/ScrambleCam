import { PHONE_CAMERA_HASH } from './src/camera/phone-protocol.js';

if (window.location.hash.startsWith(PHONE_CAMERA_HASH)) {
  document.getElementById('app')!.id = 'root';
  void import('./src/main.js');
} else {
  void import('./cubedesk/client/components/App.js');
}
