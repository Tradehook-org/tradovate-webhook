import { Link } from "wouter";
import { ArrowLeft, Shield, Lock, Eye, Database, Mail, Globe } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <Link href="/">
            <a className="inline-flex items-center text-cyan-400 hover:text-cyan-300 transition-colors mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </a>
          </Link>
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-10 h-10 text-cyan-400" />
            <h1 className="text-3xl font-bold text-white">Privacy Policy</h1>
          </div>
          <p className="text-gray-400">Last updated: January 1, 2026</p>
        </div>

        {/* Content */}
        <div className="bg-gray-800/50 rounded-xl border border-gray-700 p-8 space-y-8">
          {/* Introduction */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Globe className="w-5 h-5 text-cyan-400" />
              Introduction
            </h2>
            <p className="text-gray-300 leading-relaxed">
              TradeHook ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our webhook automation service for Tradovate trading accounts.
            </p>
          </section>

          {/* Information We Collect */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Database className="w-5 h-5 text-cyan-400" />
              Information We Collect
            </h2>
            <div className="space-y-4 text-gray-300">
              <div>
                <h3 className="font-medium text-white mb-2">Account Information</h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Tradovate account credentials (securely encrypted)</li>
                  <li>Email address associated with your Tradovate account</li>
                  <li>Account preferences and settings</li>
                </ul>
              </div>
              <div>
                <h3 className="font-medium text-white mb-2">Trading Data</h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Webhook configurations and trading rules</li>
                  <li>Trade execution history and logs</li>
                  <li>Account positions and balances (for display purposes only)</li>
                </ul>
              </div>
              <div>
                <h3 className="font-medium text-white mb-2">Technical Data</h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>IP address and browser information</li>
                  <li>Device identifiers</li>
                  <li>Usage patterns and feature interactions</li>
                </ul>
              </div>
            </div>
          </section>

          {/* How We Use Your Information */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Eye className="w-5 h-5 text-cyan-400" />
              How We Use Your Information
            </h2>
            <ul className="list-disc list-inside space-y-2 text-gray-300 ml-4">
              <li>To authenticate and connect to your Tradovate account via OAuth</li>
              <li>To execute trades based on your webhook configurations</li>
              <li>To display your account information and trade history</li>
              <li>To improve our services and user experience</li>
              <li>To communicate important updates about our service</li>
              <li>To ensure security and prevent fraud</li>
            </ul>
          </section>

          {/* Data Security */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Lock className="w-5 h-5 text-cyan-400" />
              Data Security
            </h2>
            <div className="space-y-4 text-gray-300">
              <p>
                We implement industry-leading security measures to protect your data:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong className="text-white">Post-Quantum Encryption:</strong> We use Kyber768 encryption algorithm to protect your authentication tokens, ensuring security against both current and future quantum computing threats.</li>
                <li><strong className="text-white">OAuth Authentication:</strong> We never store your Tradovate password. Authentication is handled directly through Tradovate's secure OAuth system.</li>
                <li><strong className="text-white">Encrypted Storage:</strong> All sensitive data is encrypted at rest using AES-256 encryption.</li>
                <li><strong className="text-white">Secure Transmission:</strong> All data is transmitted over HTTPS/TLS 1.3.</li>
                <li><strong className="text-white">Access Controls:</strong> Strict access controls limit who can access your data.</li>
              </ul>
            </div>
          </section>

          {/* Data Sharing */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Data Sharing and Disclosure</h2>
            <div className="space-y-4 text-gray-300">
              <p>We do not sell, trade, or rent your personal information to third parties. We may share your information only in the following circumstances:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong className="text-white">With Tradovate:</strong> To authenticate and execute trades on your behalf</li>
                <li><strong className="text-white">Legal Requirements:</strong> When required by law or to protect our rights</li>
                <li><strong className="text-white">Service Providers:</strong> With trusted partners who assist in operating our service (under strict confidentiality agreements)</li>
              </ul>
            </div>
          </section>

          {/* Data Retention */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Data Retention</h2>
            <p className="text-gray-300 leading-relaxed">
              We retain your data for as long as your account is active or as needed to provide you services. Trade history and logs are retained for 90 days. You may request deletion of your data at any time by disconnecting your Tradovate account and contacting us.
            </p>
          </section>

          {/* Your Rights */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Your Rights</h2>
            <ul className="list-disc list-inside space-y-2 text-gray-300 ml-4">
              <li>Access and review your personal data</li>
              <li>Request correction of inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Disconnect your Tradovate account at any time</li>
              <li>Export your trade history</li>
              <li>Opt out of non-essential communications</li>
            </ul>
          </section>

          {/* Contact */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Mail className="w-5 h-5 text-cyan-400" />
              Contact Us
            </h2>
            <p className="text-gray-300 leading-relaxed">
              If you have any questions about this Privacy Policy or our data practices, please contact us at:
            </p>
            <p className="text-cyan-400 mt-2">support@tradehook.org</p>
          </section>

          {/* Changes */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Changes to This Policy</h2>
            <p className="text-gray-300 leading-relaxed">
              We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date. Your continued use of the service after any changes constitutes acceptance of the new Privacy Policy.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>© 2026 TradeHook. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
