import { MotionConfig } from 'framer-motion';
import WeatherApp from './components/WeatherApp';
import { PWANotification } from './components/PWANotification';

function App() {
  return (
    // "user": respeita a preferência do sistema por menos animação.
    <MotionConfig reducedMotion="user">
      <PWANotification />
      <WeatherApp />
    </MotionConfig>
  );
}

export default App;
