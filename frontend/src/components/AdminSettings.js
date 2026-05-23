import React, { useState } from 'react';

const AdminSettings = () => {
  const [settings, setSettings] = useState({
    riskThresholds: {
      low: 0.3,
      medium: 0.6,
      high: 0.8,
      critical: 1.0
    },
    emailNotifications: true,
    autoVerification: false,
    documentRequired: true
  });

  const handleSave = () => {
    // TODO: Implement API call to save settings
    alert('Settings saved successfully!');
  };

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-6 text-white">System Settings</h2>

      <div className="space-y-6">
        {/* Risk Thresholds */}
        <div className="bg-slate-800 rounded-lg shadow p-6 border border-slate-700">
          <h3 className="text-lg font-semibold mb-4 text-white">Risk Score Thresholds</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Low Risk (0 - {settings.riskThresholds.low})
              </label>
              <input
                type="number"
                step="0.1"
                max="1"
                min="0"
                value={settings.riskThresholds.low}
                onChange={(e) => setSettings({
                  ...settings,
                  riskThresholds: {
                    ...settings.riskThresholds,
                    low: parseFloat(e.target.value)
                  }
                })}
                className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Medium Risk ({settings.riskThresholds.low} - {settings.riskThresholds.medium})
              </label>
              <input
                type="number"
                step="0.1"
                max="1"
                min="0"
                value={settings.riskThresholds.medium}
                onChange={(e) => setSettings({
                  ...settings,
                  riskThresholds: {
                    ...settings.riskThresholds,
                    medium: parseFloat(e.target.value)
                  }
                })}
                className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                High Risk ({settings.riskThresholds.medium} - {settings.riskThresholds.high})
              </label>
              <input
                type="number"
                step="0.1"
                max="1"
                min="0"
                value={settings.riskThresholds.high}
                onChange={(e) => setSettings({
                  ...settings,
                  riskThresholds: {
                    ...settings.riskThresholds,
                    high: parseFloat(e.target.value)
                  }
                })}
                className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Critical Risk ({settings.riskThresholds.high} - {settings.riskThresholds.critical})
              </label>
              <input
                type="number"
                step="0.1"
                max="1"
                min="0"
                value={settings.riskThresholds.critical}
                onChange={(e) => setSettings({
                  ...settings,
                  riskThresholds: {
                    ...settings.riskThresholds,
                    critical: parseFloat(e.target.value)
                  }
                })}
                className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Notification Settings */}
        <div className="bg-slate-800 rounded-lg shadow p-6 border border-slate-700">
          <h3 className="text-lg font-semibold mb-4 text-white">Notification Settings</h3>
          <div className="space-y-4">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={settings.emailNotifications}
                onChange={(e) => setSettings({
                  ...settings,
                  emailNotifications: e.target.checked
                })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 bg-slate-700 border-slate-600"
              />
              <span className="ml-2 text-sm text-gray-300">
                Enable email notifications for high-risk vendors
              </span>
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={settings.autoVerification}
                onChange={(e) => setSettings({
                  ...settings,
                  autoVerification: e.target.checked
                })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 bg-slate-700 border-slate-600"
              />
              <span className="ml-2 text-sm text-gray-300">
                Auto-verify vendors with low risk scores
              </span>
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={settings.documentRequired}
                onChange={(e) => setSettings({
                  ...settings,
                  documentRequired: e.target.checked
                })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 bg-slate-700 border-slate-600"
              />
              <span className="ml-2 text-sm text-gray-300">
                Require document upload for vendor registration
              </span>
            </label>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition-colors"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;



