import { MotionPreferencesProvider } from './components/MotionPrimitives.tsx';
import { SkillSwapPage } from './pages/SkillSwapPage.tsx';

export function App() {
  return (
    <MotionPreferencesProvider>
      <SkillSwapPage />
    </MotionPreferencesProvider>
  );
}

export default App;
