import Home from "./components/userComponents/Home.tsx"
import { Routes, Route } from 'react-router-dom'


export default function App() {
  return (  
    <Routes>
      <Route path="/" element={<Home />} />
    </Routes>
  );
}