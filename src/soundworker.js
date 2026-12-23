// Renders waves away from the page, so the band stays smooth while it warms up.
import { wave } from './sounds.js';

self.onmessage = ({ data: { name, who, e } }) => {
  const channels = [...new Set(wave(who, e))];
  self.postMessage({ name, channels }, channels.map((c) => c.buffer));
};
