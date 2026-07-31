import TopNav from "./components/TopNav"
import Hero from "./components/Hero"
import GameStage from "./components/GameStage"
import HowToPlay from "./components/HowToPlay"
import Eras from "./components/Eras"
import Characters from "./components/Characters"
import Leaderboard from "./components/Leaderboard"
import Footer from "./components/Footer"

export default function App() {
  return (
    <div id="game" className="min-h-screen bg-[var(--ink)] text-[var(--paper)]">
      <TopNav />
      <main>
        <Hero />
        <GameStage />
        <HowToPlay />
        <Eras />
        <Characters />
        <Leaderboard />
      </main>
      <Footer />
    </div>
  )
}
