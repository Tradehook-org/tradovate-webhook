import { useEffect, useMemo } from "react";
import { Link, useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Clock, 
  ArrowLeft,
  Share2,
  BookOpen,
  Code,
  BarChart3,
  Zap,
  Shield,
  ChevronRight,
  User
} from "lucide-react";
import Footer from "@/components/Footer";
import { useSEO } from "@/hooks/useSEO";
import { getArticleBySlug, BLOG_CATEGORIES, blogArticles, type BlogArticle } from "@/data/blog";

const categoryIcons = {
  'pine-script': Code,
  'backtesting': BarChart3,
  'ninjascript': Code,
  'automation': Zap,
  'risk-management': Shield
};

const categoryColors = {
  'pine-script': 'bg-emerald-500/10 text-emerald-500',
  'backtesting': 'bg-blue-500/10 text-blue-500',
  'ninjascript': 'bg-orange-500/10 text-orange-500',
  'automation': 'bg-purple-500/10 text-purple-500',
  'risk-management': 'bg-red-500/10 text-red-500'
};

// Simple markdown to HTML converter
function parseMarkdown(markdown: string): string {
  let html = markdown
    // Code blocks with syntax highlighting class
    .replace(/```(\w+)?\n([\s\S]*?)```/g, (_, lang, code) => {
      const langClass = lang ? `language-${lang}` : '';
      return `<pre class="bg-zinc-900 border border-zinc-800 rounded-lg p-4 overflow-x-auto my-4"><code class="${langClass}">${code.trim().replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`;
    })
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="bg-zinc-800 px-1.5 py-0.5 rounded text-emerald-400 text-sm">$1</code>')
    // Headers
    .replace(/^### (.*$)/gm, '<h3 class="text-xl font-bold mt-8 mb-4 text-white">$1</h3>')
    .replace(/^## (.*$)/gm, '<h2 class="text-2xl font-bold mt-10 mb-4 text-white border-b border-zinc-800 pb-2">$1</h2>')
    .replace(/^# (.*$)/gm, '<h1 class="text-3xl font-bold mt-8 mb-4 text-white">$1</h1>')
    // Bold and italic
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-white">$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-emerald-400 hover:text-emerald-300 underline" target="_blank" rel="noopener">$1</a>')
    // Horizontal rules
    .replace(/^---$/gm, '<hr class="border-zinc-800 my-8" />')
    // Tables
    .replace(/\|(.+)\|/g, (match) => {
      const cells = match.split('|').filter(c => c.trim());
      if (cells.every(c => c.trim().match(/^-+$/))) {
        return ''; // Skip separator row
      }
      const isHeader = match.includes('---');
      const cellTag = 'td';
      const cellsHtml = cells.map(c => `<${cellTag} class="border border-zinc-800 px-4 py-2">${c.trim()}</${cellTag}>`).join('');
      return `<tr>${cellsHtml}</tr>`;
    })
    // Unordered lists
    .replace(/^- (.*)$/gm, '<li class="ml-4 mb-2">$1</li>')
    // Ordered lists
    .replace(/^\d+\. (.*)$/gm, '<li class="ml-4 mb-2 list-decimal">$1</li>')
    // Paragraphs (must be last)
    .replace(/^(?!<[hpuol]|<li|<pre|<hr|<tr)(.+)$/gm, '<p class="mb-4 text-zinc-300 leading-relaxed">$1</p>');

  // Wrap consecutive list items
  html = html.replace(/(<li class="ml-4 mb-2">[\s\S]*?<\/li>\n?)+/g, '<ul class="list-disc mb-4 pl-4">$&</ul>');
  html = html.replace(/(<li class="ml-4 mb-2 list-decimal">[\s\S]*?<\/li>\n?)+/g, '<ol class="list-decimal mb-4 pl-4">$&</ol>');
  
  // Wrap table rows
  html = html.replace(/(<tr>[\s\S]*?<\/tr>\n?)+/g, '<table class="w-full border-collapse border border-zinc-800 my-4">$&</table>');

  return html;
}

// Generate Article schema for SEO
function generateArticleSchema(article: BlogArticle) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": article.title,
    "description": article.description,
    "author": {
      "@type": "Organization",
      "name": article.author,
      "url": "https://tradehook.org"
    },
    "publisher": {
      "@type": "Organization",
      "name": "TradeHook",
      "url": "https://tradehook.org",
      "logo": {
        "@type": "ImageObject",
        "url": "https://tradehook.org/logo.png"
      }
    },
    "datePublished": article.publishedAt,
    "dateModified": article.updatedAt || article.publishedAt,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `https://tradehook.org/blog/${article.slug}`
    },
    "keywords": article.keywords
  };
}

// Generate FAQ schema if article has FAQ section
function generateFAQSchema(content: string) {
  const faqMatch = content.match(/## Frequently Asked Questions([\s\S]*?)(?=##|$)/);
  if (!faqMatch) return null;

  const faqContent = faqMatch[1];
  const questions: { question: string; answer: string }[] = [];
  
  const qaPairs = faqContent.split(/### /);
  qaPairs.forEach(qa => {
    if (qa.trim()) {
      const lines = qa.trim().split('\n');
      const question = lines[0].replace(/\?$/, '?');
      const answer = lines.slice(1).join(' ').trim();
      if (question && answer) {
        questions.push({ question, answer });
      }
    }
  });

  if (questions.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": questions.map(q => ({
      "@type": "Question",
      "name": q.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": q.answer
      }
    }))
  };
}

export default function BlogArticlePage() {
  const params = useParams<{ slug: string }>();
  const [, setLocation] = useLocation();
  
  const article = useMemo(() => getArticleBySlug(params.slug || ''), [params.slug]);
  
  // Redirect to blog if article not found
  useEffect(() => {
    if (!article && params.slug) {
      setLocation('/blog');
    }
  }, [article, params.slug, setLocation]);

  // Set SEO and inject schema
  useSEO({
    title: article ? `${article.title} | TradeHook Blog` : 'Article Not Found | TradeHook',
    description: article?.description || 'Article not found',
    keywords: article?.keywords || '',
    canonicalPath: `/blog/${params.slug}`,
    ogType: 'article'
  });

  // Inject schema markup
  useEffect(() => {
    if (!article) return;

    const articleSchema = generateArticleSchema(article);
    const faqSchema = generateFAQSchema(article.content);

    // Remove existing schema scripts
    document.querySelectorAll('script[data-schema="article"]').forEach(el => el.remove());
    document.querySelectorAll('script[data-schema="faq"]').forEach(el => el.remove());

    // Add article schema
    const articleScript = document.createElement('script');
    articleScript.type = 'application/ld+json';
    articleScript.setAttribute('data-schema', 'article');
    articleScript.textContent = JSON.stringify(articleSchema);
    document.head.appendChild(articleScript);

    // Add FAQ schema if exists
    if (faqSchema) {
      const faqScript = document.createElement('script');
      faqScript.type = 'application/ld+json';
      faqScript.setAttribute('data-schema', 'faq');
      faqScript.textContent = JSON.stringify(faqSchema);
      document.head.appendChild(faqScript);
    }

    return () => {
      document.querySelectorAll('script[data-schema="article"]').forEach(el => el.remove());
      document.querySelectorAll('script[data-schema="faq"]').forEach(el => el.remove());
    };
  }, [article]);

  if (!article) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Article Not Found</h1>
          <Link href="/blog">
            <Button>Back to Blog</Button>
          </Link>
        </div>
      </div>
    );
  }

  const CategoryIcon = categoryIcons[article.category];
  const categoryInfo = BLOG_CATEGORIES[article.category];
  const htmlContent = parseMarkdown(article.content);

  // Get related articles
  const relatedArticles = blogArticles
    .filter(a => a.slug !== article.slug && a.category === article.category)
    .slice(0, 3);

  const handleShare = async () => {
    const url = `https://tradehook.org/blog/${article.slug}`;
    if (navigator.share) {
      await navigator.share({
        title: article.title,
        text: article.description,
        url
      });
    } else {
      await navigator.clipboard.writeText(url);
      alert('Link copied to clipboard!');
    }
  };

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

      {/* Breadcrumb */}
      <div className="border-b border-zinc-800">
        <div className="container mx-auto px-4 py-3">
          <nav className="flex items-center gap-2 text-sm text-zinc-400">
            <Link href="/" className="hover:text-white">Home</Link>
            <ChevronRight className="w-4 h-4" />
            <Link href="/blog" className="hover:text-white">Blog</Link>
            <ChevronRight className="w-4 h-4" />
            <Link href={`/blog/category/${article.category}`} className="hover:text-white">
              {categoryInfo.name}
            </Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-zinc-500 truncate max-w-[200px]">{article.title}</span>
          </nav>
        </div>
      </div>

      {/* Article Header */}
      <article className="py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            {/* Back link */}
            <Link href="/blog">
              <Button variant="ghost" className="mb-6 text-zinc-400 hover:text-white">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Blog
              </Button>
            </Link>

            {/* Category and meta */}
            <div className="flex items-center gap-3 mb-4">
              <Badge className={categoryColors[article.category]}>
                <CategoryIcon className="w-3 h-3 mr-1" />
                {categoryInfo.name}
              </Badge>
              {article.featured && (
                <Badge className="bg-amber-500/10 text-amber-500">Featured</Badge>
              )}
            </div>

            {/* Title */}
            <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
              {article.title}
            </h1>

            {/* Description */}
            <p className="text-xl text-zinc-400 mb-6">
              {article.description}
            </p>

            {/* Meta info */}
            <div className="flex flex-wrap items-center gap-6 text-sm text-zinc-400 pb-8 border-b border-zinc-800">
              <span className="flex items-center gap-2">
                <User className="w-4 h-4" />
                {article.author}
              </span>
              <span className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {new Date(article.publishedAt).toLocaleDateString('en-US', { 
                  month: 'long', 
                  day: 'numeric', 
                  year: 'numeric' 
                })}
              </span>
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                {article.readingTime} min read
              </span>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleShare}
                className="text-zinc-400 hover:text-white"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </div>

            {/* Article Content */}
            <div 
              className="prose prose-invert prose-emerald max-w-none py-8"
              dangerouslySetInnerHTML={{ __html: htmlContent }}
            />

            {/* Tags */}
            <div className="border-t border-zinc-800 pt-8 mt-8">
              <h3 className="text-sm font-medium text-zinc-400 mb-3">Keywords</h3>
              <div className="flex flex-wrap gap-2">
                {article.keywords.split(', ').map(keyword => (
                  <Badge key={keyword} variant="outline" className="text-zinc-400 border-zinc-700">
                    {keyword}
                  </Badge>
                ))}
              </div>
            </div>

            {/* CTA */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-8 mt-12 text-center">
              <h3 className="text-2xl font-bold mb-3">Ready to Automate Your Trading?</h3>
              <p className="text-zinc-400 mb-6">
                Connect your TradingView or NinjaTrader strategies to TradeHook for automated execution.
              </p>
              <div className="flex justify-center gap-4">
                <Link href="/login">
                  <Button className="bg-emerald-500 hover:bg-emerald-600">
                    Get Started Free
                  </Button>
                </Link>
                <Link href="/pinetest">
                  <Button variant="outline" className="border-zinc-700">
                    Try PineTest
                  </Button>
                </Link>
              </div>
            </div>

            {/* Related Articles */}
            {relatedArticles.length > 0 && (
              <div className="mt-12">
                <h3 className="text-2xl font-bold mb-6">Related Articles</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  {relatedArticles.map(related => (
                    <Link key={related.slug} href={`/blog/${related.slug}`}>
                      <div className="p-4 border border-zinc-800 rounded-lg hover:border-zinc-700 transition-colors cursor-pointer">
                        <h4 className="font-medium mb-2 line-clamp-2 hover:text-emerald-400">
                          {related.title}
                        </h4>
                        <p className="text-sm text-zinc-400 line-clamp-2">
                          {related.description}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </article>

      <Footer />
    </div>
  );
}
