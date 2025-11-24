import { FC } from 'react';

declare const Sidebar: FC<{
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'about' | 'contact';
  onTabChange: (tab: 'about' | 'contact') => void;
}>;

export default Sidebar;
