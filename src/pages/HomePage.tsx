import { Footer } from '../components/layout/Footer';
import { Collection } from '../sections/Collection';
import { Finale } from '../sections/Finale';
import { Matter } from '../sections/Matter';
import { Opening } from '../sections/Opening';
import { Reveal } from '../sections/Reveal';
import { Ritual } from '../sections/Ritual';

export function HomePage() {
  return (
    <>
      <main id="main" className="home">
        <Opening />
        <Matter />
        <Reveal />
        <Collection />
        <Ritual />
        <Finale />
      </main>
      <Footer compact />
    </>
  );
}
