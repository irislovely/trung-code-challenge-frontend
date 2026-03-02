import CurrencySwap from './components/CurrencySwap';
import { TokenProvider } from './contexts/TokenContext';

function App() {
  return (
    <TokenProvider>
      <div className="container">
        <header className="header">
          <h1 className="title">Currency Swap</h1>
          <p className="subtitle">Exchange tokens instantly with real-time rates</p>
        </header>

        <main className="swap-container">
          <CurrencySwap />
        </main>

        <footer className="footer">
          <p>Nguyen Quoc Trung - 99Tech Code Challenge</p>
        </footer>
      </div>
    </TokenProvider>
  );
}

export default App;