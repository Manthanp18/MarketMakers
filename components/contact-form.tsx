'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Mail } from 'lucide-react';

export function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const mailtoLink = `mailto:marketmakers1806@gmail.com?subject=${encodeURIComponent(
      formData.subject || 'Inquiry'
    )}&body=${encodeURIComponent(
      `From: ${formData.name}\nEmail: ${formData.email}\n\n${formData.message}`
    )}`;

    window.location.href = mailtoLink;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-8 rounded-2xl border-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label htmlFor="name" className="text-sm font-medium text-navy block">
            Name
          </label>
          <Input
            id="name"
            placeholder="Your name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="h-11 rounded-lg border-gray-300 focus:border-orange focus:ring-orange"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium text-navy block">
            Email
          </label>
          <Input
            id="email"
            type="email"
            placeholder="your@email.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="h-11 rounded-lg border-gray-300 focus:border-orange focus:ring-orange"
          />
        </div>
      </div>
      <div className="space-y-2">
        <label htmlFor="subject" className="text-sm font-medium text-navy block">
          Subject
        </label>
        <Input
          id="subject"
          placeholder="What can we help you with?"
          value={formData.subject}
          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
          className="h-11 rounded-lg border-gray-300 focus:border-orange focus:ring-orange"
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="message" className="text-sm font-medium text-navy block">
          Message
        </label>
        <textarea
          id="message"
          className="w-full min-h-[140px] px-4 py-3 text-sm rounded-lg border-2 border-gray-300 focus:border-orange focus:ring-2 focus:ring-orange/20 outline-none transition-colors resize-none"
          placeholder="Tell us more about your inquiry..."
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
        />
      </div>
      <Button type="submit" className="w-full bg-orange hover:bg-orange-600 h-12 text-base rounded-lg">
        <Mail className="mr-2 h-5 w-5" />
        Send Message
      </Button>
      <p className="text-sm text-gray-600 text-center pt-2">
        Or email us directly at{' '}
        <a href="mailto:marketmakers1806@gmail.com" className="text-orange hover:underline font-medium">
          marketmakers1806@gmail.com
        </a>
      </p>
    </form>
  );
}
