import {
  CUSTOMER_REVIEWS,
  GOOGLE_REVIEW_COUNT_LABEL,
  GOOGLE_REVIEW_RATING,
} from "@/app/data/customer-reviews";
import { GOOGLE_BUSINESS_URL } from "@/app/lib/site";

type CustomerReviewsProps = {
  title: string;
  intro?: string;
  reviews?: readonly (typeof CUSTOMER_REVIEWS)[number][];
  variant?: "home" | "compact";
};

export function GoogleReviewStars() {
  return (
    <span className="google-review-stars" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <svg key={index} className="google-review-star" viewBox="0 0 24 24" focusable="false">
          <path d="m12 2.4 2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.42l-5.88 3.09 1.12-6.55-4.76-4.64 6.58-.96L12 2.4Z" />
        </svg>
      ))}
    </span>
  );
}

export function GoogleReviewBadge({ className = "" }: { className?: string }) {
  return (
    <a
      className={`google-review-badge${className ? ` ${className}` : ""}`}
      href={GOOGLE_BUSINESS_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Google rating ${GOOGLE_REVIEW_RATING} with ${GOOGLE_REVIEW_COUNT_LABEL} five-star reviews`}
    >
      <span className="google-review-score">{GOOGLE_REVIEW_RATING}</span>
      <GoogleReviewStars />
      <span className="google-review-count">{GOOGLE_REVIEW_COUNT_LABEL} Five-Star Google Reviews</span>
    </a>
  );
}

export function CustomerReviews({
  title,
  intro,
  reviews = CUSTOMER_REVIEWS,
  variant = "compact",
}: CustomerReviewsProps) {
  const [lead, ...rest] = reviews;

  return (
    <section className={`customer-reviews customer-reviews-${variant}`} aria-labelledby="customer-reviews-heading">
      <div className="customer-reviews-rail">
        <div className="customer-reviews-heading">
          <span className="section-label">Words from customers</span>
          <h2 id="customer-reviews-heading">{title}</h2>
          {intro && <p>{intro}</p>}
        </div>
        <div className="customer-reviews-proof">
          <GoogleReviewBadge className="customer-reviews-google-link" />
          <p className="customer-reviews-source">
            Customer experiences shared on Google. Individual experiences; outcomes vary.
          </p>
        </div>
      </div>

      <div className="customer-review-list">
        {lead && (
          <figure className="customer-review customer-review-lead" data-testid="review-lead">
            <span className="customer-review-mark" aria-hidden="true">&ldquo;</span>
            <blockquote>{lead.text}</blockquote>
            <figcaption>
              <span className="customer-review-rule" aria-hidden="true" />
              {lead.attribution}
            </figcaption>
          </figure>
        )}
        {rest.map((review, index) => (
          <figure className="customer-review" key={review.attribution} data-testid={`review-${review.attribution.toLowerCase()}`}>
            <span className="customer-review-index" aria-hidden="true">{String(index + 2).padStart(2, "0")}</span>
            <blockquote>{review.text}</blockquote>
            <figcaption>
              <span className="customer-review-rule" aria-hidden="true" />
              {review.attribution}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
