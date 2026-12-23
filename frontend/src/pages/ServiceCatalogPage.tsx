import React from 'react';
import { Link } from 'react-router-dom';
import { Laptop, KeyRound, Cloud, Wifi, Mail, ShieldAlert, ArrowRight } from 'lucide-react';

const CATALOG_ITEMS = [
  {
    title: 'Developer Workstation Bundle',
    category: 'Hardware & Devices',
    sla: '24h Target',
    desc: 'Request a provisioned laptop, dual-monitor dock, and approved engineering IDE licenses.',
    icon: Laptop,
  },
  {
    title: 'SSO & Production Role Access',
    category: 'Identity & Access',
    sla: '8h Target',
    desc: 'Request RBAC group membership, Okta application access, or MFA hardware token reset.',
    icon: KeyRound,
  },
  {
    title: 'Cloud Sandbox / GCP Project',
    category: 'Cloud & Infrastructure',
    sla: '24h Target',
    desc: 'Provision an isolated GCP/Kubernetes namespace with budget alerts and IAM bindings.',
    icon: Cloud,
  },
  {
    title: 'Corporate VPN & Remote Access',
    category: 'Network & VPN',
    sla: '8h Target',
    desc: 'Enable IPSec/WireGuard corporate VPN certificate for remote or traveling employees.',
    icon: Wifi,
  },
  {
    title: 'Shared Mailbox & Distribution List',
    category: 'Email & Collaboration',
    sla: '24h Target',
    desc: 'Create a department alias, Slack channel integration, or conference room license.',
    icon: Mail,
  },
  {
    title: 'Security Software Exception',
    category: 'Software & Licensing',
    sla: '24h Target',
    desc: 'Submit a security-reviewed request for specialized CLI tools or local admin elevation.',
    icon: ShieldAlert,
  },
];

export const ServiceCatalogPage: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h1 className="text-xl font-bold text-slate-900">IT Service Catalog</h1>
      <p className="text-sm text-slate-500">Select a standardized enterprise service to launch a pre-configured Service Request.</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {CATALOG_ITEMS.map((item) => {
        const Icon = item.icon;
        const params = new URLSearchParams({
          type: 'SERVICE_REQUEST',
          catalog: item.title,
          title: `Request: ${item.title}`,
        });
        return (
          <div key={item.title} className="card p-6 flex flex-col justify-between hover:border-brand-600/50 transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  {item.sla}
                </span>
              </div>
              <h2 className="text-sm font-bold text-slate-900">{item.title}</h2>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{item.desc}</p>
            </div>
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">{item.category}</span>
              <Link
                to={`/tickets/new?${params.toString()}`}
                className="text-xs font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
              >
                Request Service <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
