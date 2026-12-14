import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { initialArticles } from "../../prisma/seed/articles";
import { articleCategories } from "../../prisma/seed/data";
import { extractArticlePlainText, renderArticleHtml } from "./article-content";
import { ARTICLE_LIMITS } from "./validation/article";

describe("seed artikel awal (T4.6)", () => {
  it("berisi 5-10 artikel dengan kategori valid, SEO terisi, dan tanpa istilah terlarang", () => {
    assert.ok(initialArticles.length >= 5 && initialArticles.length <= 10);

    const categorySlugs = new Set(articleCategories.map((c) => c.slug));
    const seenSlugs = new Set<string>();

    for (const article of initialArticles) {
      assert.ok(!seenSlugs.has(article.slug), `Slug duplikat: ${article.slug}`);
      seenSlugs.add(article.slug);

      assert.ok(
        categorySlugs.has(article.categorySlug),
        `Kategori invalid: ${article.categorySlug}`,
      );
      assert.ok(
        article.seoTitle.length >= 10 && article.seoTitle.length <= ARTICLE_LIMITS.seoTitleMax,
      );
      assert.ok(
        article.seoDescription.length >= 20 &&
          article.seoDescription.length <= ARTICLE_LIMITS.seoDescriptionMax,
      );

      const html = renderArticleHtml(article.contentJson);
      const plain = extractArticlePlainText(article.contentJson);
      assert.ok(plain.length >= 100);
      assert.ok(html.includes("<p>"));

      // Sesuai docs/COPYWRITING.md §3
      assert.ok(!/kemenkumham/i.test(plain));
      assert.ok(!/sk menkumham/i.test(plain));
      assert.ok(!/\btermurah\b/i.test(plain));
    }
  });
});
