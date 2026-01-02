import { useEffect } from "react";

interface SEOProps {
  title: string;
  description: string;
  keywords: string;
  canonicalPath?: string;
  ogImage?: string;
  ogType?: string;
}

/**
 * Hook to manage SEO meta tags for each page
 * Updates document title, meta description, keywords, and Open Graph tags
 */
export function useSEO({
  title,
  description,
  keywords,
  canonicalPath,
  ogImage = "/og-image.png",
  ogType = "website"
}: SEOProps) {
  useEffect(() => {
    // Set document title
    document.title = title;

    // Helper to update or create meta tag
    const setMetaTag = (name: string, content: string, isProperty = false) => {
      const attribute = isProperty ? "property" : "name";
      let element = document.querySelector(`meta[${attribute}="${name}"]`);
      
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
      }
      element.setAttribute("content", content);
    };

    // Set basic meta tags
    setMetaTag("description", description);
    setMetaTag("keywords", keywords);

    // Set Open Graph tags
    setMetaTag("og:title", title, true);
    setMetaTag("og:description", description, true);
    setMetaTag("og:type", ogType, true);
    setMetaTag("og:image", ogImage, true);
    
    // Set Twitter Card tags
    setMetaTag("twitter:card", "summary_large_image");
    setMetaTag("twitter:title", title);
    setMetaTag("twitter:description", description);
    setMetaTag("twitter:image", ogImage);

    // Set canonical URL if provided
    if (canonicalPath) {
      const baseUrl = "https://tradehook.org";
      const canonicalUrl = `${baseUrl}${canonicalPath}`;
      
      let canonicalLink = document.querySelector('link[rel="canonical"]');
      if (!canonicalLink) {
        canonicalLink = document.createElement("link");
        canonicalLink.setAttribute("rel", "canonical");
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute("href", canonicalUrl);
      
      setMetaTag("og:url", canonicalUrl, true);
    }

    // Cleanup function to reset title on unmount (optional)
    return () => {
      // Could reset to default title here if needed
    };
  }, [title, description, keywords, canonicalPath, ogImage, ogType]);
}

export default useSEO;
