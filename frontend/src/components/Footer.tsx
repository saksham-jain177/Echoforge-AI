import { FaGithub, FaLinkedin, FaKaggle } from 'react-icons/fa';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="app-footer">
      <div className="footer-content">
        <div className="footer-brand">
          <a href="/" className="footer-logo">
            <span>EchoForge</span>
          </a>
          <p className="footer-tagline">Intelligent AI Assistant</p>
        </div>
        
        <div className="footer-links">
          <a 
            href="https://github.com/saksham-jain177" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="footer-link"
            aria-label="GitHub"
          >
            <FaGithub className="footer-icon" />
            <span>GitHub</span>
          </a>
          
          <a 
            href="https://www.linkedin.com/in/saksham-j-95a206225/" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="footer-link"
            aria-label="LinkedIn"
          >
            <FaLinkedin className="footer-icon" />
            <span>LinkedIn</span>
          </a>
          
          <a 
            href="https://www.kaggle.com/" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="footer-link"
            aria-label="Kaggle"
          >
            <FaKaggle className="footer-icon" />
            <span>Kaggle</span>
          </a>
        </div>
        
        <div className="footer-copyright">
          &copy; {currentYear} EchoForge AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
