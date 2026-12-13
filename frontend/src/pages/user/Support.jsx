import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HelpCircle,
  ChevronDown,
  MapPin,
  BellRing,
  CreditCard,
  Star,
  ArrowRight,
} from 'lucide-react';

const FAQS = [
  {
    q: 'How are technicians matched to my repair request?',
    a: 'When you book a service, nearby verified technicians skilled in that appliance within 5 km are notified immediately. If nobody accepts within 60 seconds, the search automatically widens to 10 km.',
  },
  {
    q: 'When are my phone number and exact address shared?',
    a: 'For privacy, technicians only see the approximate area and distance before accepting. Your full address, landmark, and phone number are revealed only to the single technician who accepts your request.',
  },
  {
    q: 'Can I cancel a booking?',
    a: 'Yes. You can cancel any request directly from My Orders or Order Details while its status is still Pending.',
  },
  {
    q: 'How do Razorpay UPI payments work?',
    a: 'After the technician completes the repair and enters the final bill, you can pay on the spot or tap Pay via Razorpay UPI directly on your Order Details or Payments page using Google Pay, PhonePe, Paytm, or any UPI ID.',
  },
  {
    q: 'How do I print or save my service invoice?',
    a: 'Open any completed order in My Orders or Payments and click Print Invoice to print or save it as a PDF.',
  },
];

const STEPS = [
  {
    icon: MapPin,
    title: '1. Pick Appliance & Location',
    desc: 'Select your device card, describe the issue, and pin your exact location.',
  },
  {
    icon: BellRing,
    title: '2. Instant Technician Match',
    desc: 'Nearby certified technicians receive a live alert and accept within minutes.',
  },
  {
    icon: CreditCard,
    title: '3. Service & Razorpay UPI',
    desc: 'Track arrival live on the map and pay seamlessly via Cash, Card, or Razorpay UPI.',
  },
  {
    icon: Star,
    title: '4. Invoice & Rating',
    desc: 'Download/print your service receipt and rate your technician.',
  },
];

const Support = () => {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Help &amp; Service Guide
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Learn how bookings, live tracking, warranties, and Razorpay UPI payments work.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2"
            >
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-sm">{step.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{step.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-3">
        <h2 className="font-bold text-slate-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-brand-600" />
          Frequently Asked Questions
        </h2>

        <div className="divide-y divide-slate-100">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx} className="py-3">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left font-semibold text-sm text-slate-800 hover:text-brand-700"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 flex-shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-brand-600' : 'text-slate-400'
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-brand-50 border border-brand-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-brand-900">Ready to book a repair?</h3>
          <p className="text-xs text-brand-700 mt-0.5">
            Select your electronics item or pick one of your saved devices.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/my-devices"
            className="px-4 py-2 rounded-xl bg-white border border-brand-200 text-brand-700 text-xs font-semibold hover:bg-brand-100"
          >
            My Devices
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
          >
            Book Service <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Support;
