import type { Metadata } from "next";
import { getAllPosts } from "@/lib/posts";
import BlogCard from "@/components/BlogCard";

export const dynamic = "force-static";
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Blog - BetBetter",
  description: "Education, bankroll tips, and model deep-dives.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndex() {
  const posts = await getAllPosts();

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
            BetBetter Blog
          </h1>
          <p className="text-gray-300 text-lg max-w-2xl mx-auto">
            Expert insights, betting strategies, and deep dives into our
            prediction methodology
          </p>

          {/* Stats Bar */}
          <div className="flex flex-wrap justify-center gap-6 mt-8">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {posts.length}+
              </div>
              <div className="text-sm text-muted-foreground">Articles</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-secondary">5</div>
              <div className="text-sm text-muted-foreground">Min Avg Read</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">Weekly</div>
              <div className="text-sm text-muted-foreground">Updates</div>
            </div>
          </div>
        </div>

        {/* Blog Grid */}
        <section className="rounded-3xl border border-border bg-card p-8 md:p-12 shadow-2xl">
          {posts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {posts.map((post) => (
                <BlogCard
                  key={post.slug}
                  slug={post.slug}
                  title={post.title}
                  date={post.date}
                  excerpt={post.excerpt}
                  cover={post.cover}
                  tags={post.tags}
                  readingMinutes={post.readingMinutes}
                />
              ))}
            </div>
          ) : (
            // Empty State
            <div className="text-center py-16">
              <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg
                  className="w-12 h-12 text-primary"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                  />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">
                Coming Soon
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                We&apos;re working on some amazing content to help you make
                better betting decisions. Check back soon!
              </p>
            </div>
          )}
        </section>

        {/* Newsletter CTA */}
        <div className="text-center mt-16">
          <div className="bg-gradient-to-r from-primary/10 to-secondary/10 rounded-2xl p-8 border border-border">
            <h3 className="text-2xl font-bold text-white mb-4">
              Never Miss an Update
            </h3>
            <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
              Get the latest betting insights and strategy tips delivered
              straight to your inbox.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-4 py-3 rounded-xl bg-background border border-border text-white placeholder-gray-400 focus:outline-none focus:border-primary transition-colors"
              />
              <button className="bg-primary hover:bg-green-500 text-primary-foreground font-semibold px-6 py-3 rounded-xl transition-all duration-200 transform hover:scale-105 shadow-brb-green">
                Subscribe
              </button>
            </div>
          </div>
        </div>

        {/* Decorative dots */}
        <div className="flex justify-center mt-12 space-x-3">
          <div className="w-3 h-3 bg-primary rounded-full animate-pulse-slow"></div>
          <div className="w-3 h-3 bg-secondary rounded-full animate-pulse-slow animation-delay-2000"></div>
          <div className="w-3 h-3 bg-primary rounded-full animate-pulse-slow animation-delay-4000"></div>
        </div>
      </div>
    </div>
  );
}
