import React from 'react';
import { AppProvider, Frame, TopBar, Navigation } from '@shopify/polaris';
import { HomeIcon, AnalyticsIcon, ProductsIcon, SettingsIcon } from '@shopify/polaris-icons';
import enTranslations from '@shopify/polaris/locales/en.json';
import './App.css';
import Dashboard from './components/Dashboard';

function App() {
  const [selectedItem, setSelectedItem] = React.useState('dashboard');

  const navigationMarkup = (
    <Navigation location="/">
      <Navigation.Section
        items={[
          {
            label: 'Dashboard',
            icon: HomeIcon,
            selected: selectedItem === 'dashboard',
            onClick: () => setSelectedItem('dashboard'),
          },
          {
            label: 'Products',
            icon: ProductsIcon,
            selected: selectedItem === 'products',
            onClick: () => setSelectedItem('products'),
          },
          {
            label: 'Analytics',
            icon: AnalyticsIcon,
            selected: selectedItem === 'analytics',
            onClick: () => setSelectedItem('analytics'),
          },
          {
            label: 'Settings',
            icon: SettingsIcon,
            selected: selectedItem === 'settings',
            onClick: () => setSelectedItem('settings'),
          },
        ]}
      />
    </Navigation>
  );

  const topBarMarkup = (
    <TopBar showNavigationToggle />
  );

  const renderContent = () => {
    switch (selectedItem) {
      case 'dashboard':
        return <Dashboard />;
      case 'products':
        return <div>Products page coming soon...</div>;
      case 'analytics':
        return <div>Analytics page coming soon...</div>;
      case 'settings':
        return <div>Settings page coming soon...</div>;
      default:
        return <Dashboard />;
    }
  };

  return (
    <AppProvider i18n={enTranslations}>
      <Frame
        topBar={topBarMarkup}
        navigation={navigationMarkup}
        showMobileNavigation={false}
      >
        {renderContent()}
      </Frame>
    </AppProvider>
  );
}

export default App;
