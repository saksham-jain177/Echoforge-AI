import React from 'react';
import { FiX, FiInfo, FiMail, FiGithub, FiLinkedin } from 'react-icons/fi';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'about' | 'contact';
  onTabChange: (tab: 'about' | 'contact') => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  activeTab,
  onTabChange,
}) => {
  if (!isOpen) return null;

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-tabs">
          <button
            className={`sidebar-tab ${activeTab === 'about' ? 'active' : ''}`}
            onClick={() => onTabChange('about')}
          >
            <FiInfo className="tab-icon" /> About
          </button>
          <button
            className={`sidebar-tab ${activeTab === 'contact' ? 'active' : ''}`}
            onClick={() => onTabChange('contact')}
          >
            <FiMail className="tab-icon" /> Contact
          </button>
        </div>
        <button className="close-button" onClick={onClose} aria-label="Close sidebar">
          <FiX />
        </button>
      </div>

      <div className="sidebar-content">
        {activeTab === 'about' ? (
          <div className="about-tab">
            <h3>About EchoForge AI</h3>
            <p>
              EchoForge AI is an intelligent assistant designed to help you with various tasks,
              answer questions, and provide useful information.
            </p>
            <div className="features">
              <h4>Features:</h4>
              <ul>
                <li>Natural language understanding</li>
                <li>Voice interaction</li>
                <li>Context-aware responses</li>
                <li>Conversation history</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="contact-tab">
            <h3>Get in Touch</h3>
            <p>Have questions or feedback? Reach out to us through these channels:</p>
            
            <div className="contact-methods">
              <a
                href="https://github.com/saksham-jain177"
                target="_blank"
                rel="noopener noreferrer"
                className="contact-link"
              >
                <FiGithub className="contact-icon" />
                GitHub: saksham-jain177
              </a>
              
              <a
                href="https://www.linkedin.com/in/saksham-j-95a206225/"
                target="_blank"
                rel="noopener noreferrer"
                className="contact-link"
              >
                <FiLinkedin className="contact-icon" />
                LinkedIn Profile
              </a>
              
              <a href="mailto:contact@example.com" className="contact-link">
                <FiMail className="contact-icon" />
                contact@example.com
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
