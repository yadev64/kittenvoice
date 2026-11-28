import Nav from './components/Nav.jsx';
import Hero from './components/Hero.jsx';
import Normal from './components/Normal.jsx';
import Mini from './components/Mini.jsx';
import Micro from './components/Micro.jsx';
import Cast from './components/Cast.jsx';
import Install from './components/Install.jsx';
import Private from './components/Private.jsx';
import Support from './components/Support.jsx';
import Closing from './components/Closing.jsx';
import Pet from './components/Pet.jsx';

// The page shell never re-renders: the design kit's scripts decorate it once it is in the DOM.
// Only the interactive parts inside each section hold state.
export default function App() {
  return (
    <>
      <Nav />
      <main id="top">
        <Hero />
        <Normal />
        <Mini />
        <Micro />
        <Cast />
        <Install />
        <Private />
        <Support />
      </main>
      <Closing />
      <Pet />
    </>
  );
}
