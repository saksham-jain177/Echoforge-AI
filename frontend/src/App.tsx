import { useState, useEffect, useRef, useCallback } from 'react';
import { useConversationStore } from './state/useConversationStore';
import type { BotState } from './types/conversation';
import { findMemoryAnswer } from './services/memoryRouter';
import { useVosk } from './hooks/useVosk';
import { useTTS } from './hooks/useTTS';
import { sendMessage } from './services/api';
import { Typewriter } from './components/Typewriter';
import { BotMessage } from './components/BotMessage';

// Styles
import './styles/global.css';

// Icons
import { FiMic, FiSend, FiX, FiZap, FiZapOff, FiHelpCircle, FiRefreshCw, FiMail, FiSun, FiMoon } from 'react-icons/fi';
import { FaGithub, FaLinkedin } from 'react-icons/fa';

// State hints for bot status
const stateHints: Record<BotState, { title: string; helper: string }> = {
  idle: {
    title: 'Active',
    helper: 'Type a message or click the mic to speak',
  },
  listening: {
    title: 'Listening...',
    helper: 'Speak now, I\'m listening',
  },
  processing: {
    title: 'Processing',
    helper: 'Thinking about your request...',
  },
  speaking: {
    title: 'Speaking',
    helper: 'I\'m responding to your message',
  },
};

// Main App Component
export const App = () => {
  // State
  const [promptInput, setPromptInput] = useState('');
  const [showSidebar, setShowSidebar] = useState(false);
  const [activeTab, setActiveTab] = useState<'about' | 'contact' | 'settings'>('about');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const inputRef = useRef<HTMLInputElement>(null);

  // Hooks
  const {
    isReady: isVoskReady,
    isListening,
    transcript,
    partial,
    startListening,
    stopListening,
    setTranscript
  } = useVosk();

  const { speak, cancel: cancelSpeech, isSpeaking } = useTTS();

  // Zustand store
  const {
    botState,
    messages,
    setBotState,
    resetConversation,
    addMessage,
    selectedModel,
    availableModels,
    userApiKey,
    setUserApiKey,
    setSelectedModel,
    fetchAvailableModels
  } = useConversationStore();

  // Initialize models
  useEffect(() => {
    fetchAvailableModels();
  }, [fetchAvailableModels]);

  // Theme Effect
  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Sync Vosk state with Store
  useEffect(() => {
    if (isListening) {
      setBotState('listening');
    } else if (isSpeaking) {
      setBotState('speaking');
    } else if (botState !== 'processing') {
      setBotState('idle');
    }
  }, [isListening, isSpeaking, setBotState, botState]);

  // Handle Transcript updates
  useEffect(() => {
    if (transcript) {
      setPromptInput(transcript);
    }
  }, [transcript]);

  // Event Handlers
  const processResponse = async (text: string) => {
    // Check for predefined responses
    const memoryAnswer = findMemoryAnswer(text);
    if (memoryAnswer) {
      addMessage({
        author: 'bot',
        text: memoryAnswer.answer
      });
      speak(memoryAnswer.answer, {}, () => setBotState('idle'));
      return;
    }

    // Process the message
    setBotState('processing');

    try {
      const result = await sendMessage(text, selectedModel, userApiKey || undefined);
      if (result.error) {
        addMessage({ author: 'bot', text: `Error: ${result.error}` });
        setBotState('idle');
      } else {
        addMessage({ author: 'bot', text: result.response });
        speak(result.response, {}, () => setBotState('idle'));
      }
    } catch (e) {
      addMessage({ author: 'bot', text: "Sorry, something went wrong." });
    } finally {
      // State update handled by effect
    }
  };

  const handlePromptSubmit = useCallback((text?: string) => {
    const message = (text || promptInput).trim();
    if (!message) return;

    if (isListening) stopListening();

    addMessage({
      author: 'user',
      text: message
    });

    setPromptInput('');
    setTranscript('');

    processResponse(message);

  }, [promptInput, addMessage, isListening, stopListening, setTranscript, selectedModel, userApiKey, speak]);

  // Event Handlers
  const handleMicToggle = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      setTranscript(''); // Clear previous
      startListening();
    }
  }, [isListening, stopListening, startListening, setTranscript]);

  // Keyboard shortcuts and navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInputActive = document.activeElement?.tagName === 'INPUT';

      // Toggle sidebar with Shift+Tab
      if (e.shiftKey && e.key === 'Tab') {
        e.preventDefault();
        setShowSidebar(prev => {
          if (!prev) return true;
          return true;
        });
        if (showSidebar) {
          setActiveTab(prev => {
            if (prev === 'about') return 'contact';
            if (prev === 'contact') return 'settings';
            return 'about';
          });
        }
      }
      // Close sidebar with Escape
      else if (e.key === 'Escape') {
        setShowSidebar(false);
      }
      // Focus input with /
      else if (e.key === '/' && !isInputActive) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      // Toggle Mic with Alt+A
      else if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleMicToggle();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSidebar, handleMicToggle]);



  const handleReset = useCallback(() => {
    resetConversation();
    cancelSpeech();
    setTranscript('');
    setPromptInput('');
  }, [resetConversation, cancelSpeech, setTranscript]);



  const handleFormSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    handlePromptSubmit();
  }, [handlePromptSubmit]);

  const hint = stateHints[botState] ?? stateHints.idle;

  const botStatusIndicator = {
    idle: <FiZap className="status-icon idle" />,
    listening: <div className="pulse-ring"><FiMic className="status-icon listening" /></div>,
    processing: <div className="spinner" />,
    speaking: <FiZapOff className="status-icon speaking" />
  };

  const [showHelperHint, setShowHelperHint] = useState(false);

  useEffect(() => {
    const hasSeenHint = sessionStorage.getItem('hasSeenShiftTabHint');
    if (!hasSeenHint) {
      const timer = setTimeout(() => {
        setShowHelperHint(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const dismissHint = () => {
    setShowHelperHint(false);
    sessionStorage.setItem('hasSeenShiftTabHint', 'true');
  };

  // Auto-close hint after 4 seconds
  useEffect(() => {
    if (showHelperHint) {
      const timer = setTimeout(() => {
        dismissHint();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [showHelperHint]);

  return (
    <div className="app-shell">
      {/* Left Sidebar - Transcript */}
      <aside className="left-sidebar">
        <div className="sidebar-header">
          <h3>LIVE TRANSCRIPT</h3>
        </div>
        <div className="transcript-container">
          {partial || transcript ? (
            <div className="transcript-content">
              <p className="transcript-text">
                <Typewriter text={transcript} />
              </p>
              <p className="transcript-partial">{partial}</p>
            </div>
          ) : (
            <div className="transcript-placeholder">
              Waiting for voice input...
            </div>
          )}
        </div>
      </aside>

      {/* Main Content - Chat */}
      <main className="main-content">
        <header className="app-header">
          <h1>ECHOFORGE AI</h1>
          <div className="header-controls">
            <button
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              data-tooltip={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              data-tooltip-pos="bottom"
            >
              {theme === 'dark' ? <FiSun /> : <FiMoon />}
            </button>
            <div className="status-bar-inline">
              <div className="status-indicator">
                {botStatusIndicator[botState]}
                <span className="status-text">{hint.title.toUpperCase()}</span>
              </div>
              <button
                onClick={handleReset}
                className="reset-button"
                data-tooltip="Reset System"
                data-tooltip-pos="bottom"
              >
                <FiRefreshCw />
              </button>
            </div>
          </div>
        </header>

        <div className="chat-container">
          <div className="messages">
            {messages.length === 0 ? (
              <div className="empty-state">
                <h2>SYSTEM ONLINE</h2>
                <p>Awaiting input. Initialize conversation via voice or text.</p>
              </div>
            ) : (
              <div className="message-list">
                {messages.map((msg, idx) => (
                  <div key={msg.id || idx} className={`message ${msg.author}`}>
                    {msg.author === 'system' ? (
                      <div className="system-message-content">
                        {msg.text}
                      </div>
                    ) : (
                      <div className="message-content">
                        {msg.author === 'bot' ? (
                          <BotMessage text={msg.text} />
                        ) : (
                          msg.text
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleFormSubmit} className="input-container">
            <div className="input-wrapper">
              <input
                ref={inputRef}
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Enter command or query..."
                disabled={botState === 'processing'}
                aria-label="Type your message"
              />
              <div className="button-group">
                <button
                  type="button"
                  className={`icon-button mic-button ${botState === 'listening' ? 'listening' : ''}`}
                  onClick={handleMicToggle}
                  disabled={botState === 'processing' || !isVoskReady}
                  aria-label={botState === 'listening' ? 'Stop listening' : 'Start voice input'}
                  data-tooltip={!isVoskReady ? 'Loading Voice Model...' : (botState === 'listening' ? 'Stop Recording' : 'Activate Voice Input')}
                >
                  <FiMic />
                </button>
                <button
                  type="submit"
                  className="icon-button send-button"
                  disabled={!promptInput.trim() || botState === 'processing'}
                  aria-label="Send message"
                  data-tooltip="Transmit Message"
                >
                  <FiSend />
                </button>
                {botState === 'speaking' && (
                  <button
                    type="button"
                    className="icon-button stop-button"
                    onClick={cancelSpeech}
                    aria-label="Stop speaking"
                    data-tooltip="Stop Speaking"
                  >
                    <FiX />
                  </button>
                )}
              </div>
            </div>
            <div className="prompt-hint">{hint.helper}</div>
          </form>
        </div>
      </main >

      {/* Helper Hint Bubble */}
      {
        showHelperHint && (
          <div className="helper-hint-bubble" onClick={dismissHint}>
            <span>Try pressing <kbd>Shift + Tab</kbd></span>
            <button className="close-hint" onClick={(e) => { e.stopPropagation(); dismissHint(); }}>
              <FiX />
            </button>
          </div>
        )
      }

      {/* Floating Help Button */}
      <button
        className="floating-help-btn"
        onClick={() => setShowSidebar(true)}
        data-tooltip="System Info (Shift+Tab)"
      >
        <FiHelpCircle />
      </button>

      {/* Right Sidebar - Help/Contact */}
      <div className={`right-sidebar ${showSidebar ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="tabs">
            <button
              className={`tab-btn ${activeTab === 'about' ? 'active' : ''}`}
              onClick={() => setActiveTab('about')}
            >
              ABOUT
            </button>
            <button
              className={`tab-btn ${activeTab === 'contact' ? 'active' : ''}`}
              onClick={() => setActiveTab('contact')}
            >
              CONTACT
            </button>
            <button
              className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              SETTINGS
            </button>
          </div>
          <button
            className="close-sidebar"
            onClick={() => setShowSidebar(false)}
          >
            <FiX />
          </button>
        </div>

        <div className="sidebar-content">
          {activeTab === 'about' ? (
            <div className="tab-content fade-in">
              <h3>ECHOFORGE AI</h3>
              <p>Neural interface simulating Saksham Jain's professional persona.</p>

              <div className="info-section">
                <h4>KEYBOARD SHORTCUTS</h4>
                <ul className="key-list">
                  <li><kbd>Alt+A</kbd> Start/Stop Voice</li>
                  <li><kbd>/</kbd> Jump to Chat Box</li>
                  <li><kbd>Shift+Tab</kbd> Open/Close Settings</li>
                  <li><kbd>Esc</kbd> Close Settings</li>
                </ul>
              </div>

              <div className="info-section">
                <h4>SYSTEM</h4>
                <p>Vosk WASM (Offline STT)</p>
                <p>OpenRouter (LLM)</p>
                <p>React + Vite (Core)</p>
              </div>
            </div>
          ) : activeTab === 'contact' ? (
            <div className="tab-content fade-in">
              <h3>CONTACT UPLINK</h3>
              <div className="contact-list">
                <a href="https://github.com/saksham-jain177" target="_blank" rel="noopener noreferrer" className="contact-item">
                  <FaGithub className="contact-icon" />
                  <span>GitHub</span>
                </a>
                <a href="https://www.linkedin.com/in/saksham-j-95a206225/" target="_blank" rel="noopener noreferrer" className="contact-item">
                  <FaLinkedin className="contact-icon" />
                  <span>LinkedIn</span>
                </a>
                <a href="mailto:177sakshamjain@gmail.com" className="contact-item">
                  <FiMail className="contact-icon" />
                  <span>Email</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="tab-content fade-in">
              <h3>SYSTEM SETTINGS</h3>

              <div className="info-section">
                <h4>MODEL SELECTION</h4>
                <select
                  className="settings-select"
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                >
                  {availableModels.map(model => (
                    <option key={model.id} value={model.id}>
                      {model.name}
                    </option>
                  ))}
                </select>
                <p className="settings-hint">
                  {availableModels.find(m => m.id === selectedModel)?.premium
                    ? "Requires API Key"
                    : "Free to use"}
                </p>
              </div>

              <div className="info-section">
                <h4>OPENROUTER API KEY</h4>
                <input
                  type="password"
                  className="settings-input"
                  placeholder="sk-or-..."
                  value={userApiKey || ''}
                  onChange={(e) => setUserApiKey(e.target.value)}
                />
                <p className="settings-hint">
                  To access premium models, please kindly provide your OpenRouter API key.
                  Rest assured, your key is used only for this session and is never stored permanently.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div >
  );
}

export default App;
