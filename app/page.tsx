import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { EACard } from '@/components/ea-card';
import { ContactForm } from '@/components/contact-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, Shield, Zap, BarChart3, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export default async function HomePage() {
  const supabase = await createClient();

  // Fetch published EAs
  const { data: eas } = await supabase
    .from('eas')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative py-24 md:py-32 overflow-hidden bg-gradient-to-br from-gray-50 via-white to-gray-50">
          <div className="container relative px-4 mx-auto max-w-6xl">
            <div className="max-w-4xl mx-auto text-center space-y-8">
              <h1 className="text-5xl md:text-6xl font-bold text-navy leading-tight">
                Professional Algo-Trading Solutions
              </h1>
              <p className="text-xl text-gray-600 leading-relaxed max-w-3xl mx-auto">
                Expert Advisors and managed trading services for MetaTrader 5.
                Maximize your trading potential with our proven algorithms.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <a href="#expert-advisors">
                  <Button size="lg" className="bg-orange hover:bg-orange-600 h-12 px-8 text-base">
                    View Expert Advisors
                  </Button>
                </a>
                <a href="#contact">
                  <Button size="lg" variant="outline" className="h-12 px-8 text-base border-2">
                    Contact Us
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 border-y bg-white">
          <div className="container px-4 mx-auto max-w-6xl">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 rounded-xl bg-orange/10">
                  <TrendingUp className="w-8 h-8 text-orange" />
                </div>
                <h3 className="text-xl font-semibold text-navy">Proven Performance</h3>
                <p className="text-[15px] text-gray-600 leading-relaxed">
                  Our EAs are rigorously tested and optimized for consistent profitability
                </p>
              </div>
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 rounded-xl bg-orange/10">
                  <Shield className="w-8 h-8 text-orange" />
                </div>
                <h3 className="text-xl font-semibold text-navy">Risk Management</h3>
                <p className="text-[15px] text-gray-600 leading-relaxed">
                  Built-in risk controls and stop-loss mechanisms to protect your capital
                </p>
              </div>
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 rounded-xl bg-orange/10">
                  <Zap className="w-8 h-8 text-orange" />
                </div>
                <h3 className="text-xl font-semibold text-navy">24/7 Trading</h3>
                <p className="text-[15px] text-gray-600 leading-relaxed">
                  Automated execution means you never miss an opportunity
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Expert Advisors Section */}
        <section id="expert-advisors" className="py-20 bg-white">
          <div className="container px-4 mx-auto max-w-6xl">
            <div className="text-center space-y-3 mb-16">
              <h2 className="text-4xl font-bold text-navy">
                Expert Advisors
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Choose from our collection of professional trading algorithms,
                each designed for specific market conditions and strategies.
              </p>
            </div>

            {eas && eas.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {eas.map((ea) => (
                  <EACard key={ea.id} ea={ea} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <BarChart3 className="w-12 h-12 text-muted-foreground/40 mb-4" />
                  <p className="text-muted-foreground">
                    Expert Advisors coming soon. Check back later or contact us for more information.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </section>

        {/* Services Section */}
        <section id="services" className="py-20 bg-[#F5F5F7]">
          <div className="container px-4 mx-auto max-w-6xl">
            <div className="text-center space-y-3 mb-16">
              <h2 className="text-4xl font-bold text-navy">
                Our Services
              </h2>
              <p className="text-lg text-gray-600">
                Beyond Expert Advisors, we offer comprehensive trading solutions
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
              <Card className="border-2 hover:border-orange/20 transition-colors">
                <CardContent className="p-8">
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-orange/10">
                      <Users className="w-7 h-7 text-orange" />
                    </div>
                    <div className="space-y-3">
                      <h3 className="text-xl font-semibold text-navy">Managed Accounts</h3>
                      <p className="text-[15px] text-gray-600 leading-relaxed">
                        Let our team manage your MT5 account with our proven strategies.
                        We handle everything while you track your performance in real-time.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-2 hover:border-orange/20 transition-colors">
                <CardContent className="p-8">
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-orange/10">
                      <BarChart3 className="w-7 h-7 text-orange" />
                    </div>
                    <div className="space-y-3">
                      <h3 className="text-xl font-semibold text-navy">EA Customization</h3>
                      <p className="text-[15px] text-gray-600 leading-relaxed">
                        Need a custom trading algorithm? Our team can develop and optimize
                        Expert Advisors tailored to your specific requirements.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section id="contact" className="py-20 bg-white">
          <div className="container px-4 mx-auto max-w-4xl">
            <div className="text-center space-y-3 mb-16">
              <h2 className="text-4xl font-bold text-navy">
                Get In Touch
              </h2>
              <p className="text-lg text-gray-600">
                Have questions or need more information? Contact us and we&apos;ll get back to you soon.
              </p>
            </div>

            <div className="max-w-2xl mx-auto">
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
