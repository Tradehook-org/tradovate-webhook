import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Calendar, 
  Clock, 
  ArrowRight,
  BookOpen,
  Code,
  BarChart3,
  Zap,
  Shield,
  ChevronRight
} from "lucide-react";
import Footer from "@/components/Footer";
import { useSEO } from "@/hooks/useSEO";
import { blogArticles, BLOG_CATEGORIES, type BlogArticle } from "@/data/blog";

const categoryIcons = {
  'pine-script': Code,
  'backtesting': BarChart3,
  'ninjascript': Code,
  'automation': Zap,
  'risk-management': Shield
};

const categoryColors = {
  'pine-script': 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20',
  'backtesting': 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20',
  'ninjascript': 'bg-orange-500/10 text-orange-500 hover:bg-orange-500/20',
  'automation': 'bg-purple-500/10 text-purple-500 hover:bg-purple-500/20',
  'risk-management': 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
};

function ArticleCard({ article }: { article: BlogArticle }) {
  const CategoryIcon = categoryIcons[article.category];
  const categoryInfo = BLOG_CATEGORIES[article.category];
  
  return (
    <Link href={`/blog/${article.slug}`}>
      <Card className="h-full hover:shadow-lg transition-all duration-300 cursor-pointer group border-zinc-800 bg-zinc-900/50">
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <Badge 
              variant="secondary" 
              className={categoryColors[article.category]}
            >
              <CategoryIcon className="w-3 h-3 mr-1" />
              {categoryInfo.name}
            </Badge>
            {article.featured && (
              <Badge variant="default" className="bg-amber-500/10 text-amber-500">
                Featured
              </Badge>
            )}
          </div>
          <CardTitle className="text-xl group-hover:text-emerald-400 transition-colors line-clamp-2">
            {article.title}
          </CardTitle>
          <CardDescription className="line-clamp-2">
            {article.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between text-sm text-zinc-400">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {new Date(article.publishedAt).toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric', 
                  year: 'numeric' 
                })}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {article.readingTime} min read
              </span>
            </div>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function Blog() {
  useSEO({
    title: "Blog | TradeHook - Trading Automation Resources & Tutorials",
    description: "Learn Pine Script, backtesting strategies, and trading automation. Free tutorials, guides, and resources for TradingView and NinjaTrader traders.",
    keywords: "trading blog, pine script tutorials, backtesting guides, trading automation, tradingview tips, ninjascript tutorials, algorithmic trading",
    canonicalPath: "/blog",
    ogType: "website"
  });

  const featuredArticles = blogArticles.filter(a => a.featured);
  const recentArticles = [...blogArticles].sort((a, b) => 
    new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <header className="border-b border-zinc-800">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <img src="/images/partners/tradehook-logo.png" alt="TradeHook" className="h-8 w-8" />
              <span className="text-2xl font-bold text-emerald-400">TradeHook</span>
            </div>
          </Link>
          <nav className="flex items-center gap-6">
            <Link href="/blog" className="text-emerald-400 font-medium">Blog</Link>
            <Link href="/tradingview" className="text-zinc-400 hover:text-white transition-colors">TradingView</Link>
            <Link href="/ninjatrader" className="text-zinc-400 hover:text-white transition-colors">NinjaTrader</Link>
            <Link href="/login">
              <Button variant="outline" className="border-emerald-500 text-emerald-400 hover:bg-emerald-500/10">
                Login
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 border-b border-zinc-800">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="w-6 h-6 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Resources & Tutorials</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Trading Automation Blog
            </h1>
            <p className="text-xl text-zinc-400">
              Learn Pine Script, backtesting strategies, and trading automation. 
              Free tutorials and guides for TradingView and NinjaTrader traders.
            </p>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-8 border-b border-zinc-800">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap gap-3">
            {Object.entries(BLOG_CATEGORIES).map(([key, category]) => {
              const Icon = categoryIcons[key as keyof typeof categoryIcons];
              return (
                <Link key={key} href={`/blog/category/${key}`}>
                  <Badge 
                    variant="outline" 
                    className={`${categoryColors[key as keyof typeof categoryColors]} cursor-pointer px-4 py-2 text-sm`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {category.name}
                  </Badge>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Articles */}
      {featuredArticles.length > 0 && (
        <section className="py-12">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <span className="text-amber-400">★</span> Featured Articles
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredArticles.map(article => (
                <ArticleCard key={article.slug} article={article} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* All Articles */}
      <section className="py-12 border-t border-zinc-800">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold mb-6">All Articles</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentArticles.map(article => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 border-t border-zinc-800">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Automate Your Trading?</h2>
          <p className="text-zinc-400 mb-8 max-w-2xl mx-auto">
            Put your knowledge into practice. Connect your TradingView or NinjaTrader strategies 
            to TradeHook for automated trade execution.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/login">
              <Button size="lg" className="bg-emerald-500 hover:bg-emerald-600">
                Get Started Free
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/pinetest">
              <Button size="lg" variant="outline" className="border-zinc-700 hover:bg-zinc-800">
                Try PineTest
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
