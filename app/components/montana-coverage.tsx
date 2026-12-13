/* eslint-disable @next/next/no-img-element */
"use client";

import { FormEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  type CountyName,
  type DetentionFacility,
  getCountyDetention,
} from "@/app/data/montana-detention";
import { CITY_GUIDES, hasJailGuide } from "@/app/data/seo-pages";
import { MONTANA_COUNTY_PATHS, MONTANA_STATE_OUTLINE } from "@/app/data/montana-counties";
import { COUNTIES, EMAIL_ADDRESS, PHONE_DISPLAY, PHONE_LINK } from "@/app/lib/site";

function getOfficialLinkLabel(facility: DetentionFacility) {
  if (facility.officialLinkLabel) return facility.officialLinkLabel;
  if (facility.kind === "Sheriff's office") return "Sheriff's Office Information";
  if (facility.kind === "Temporary hold facility") return "Sheriff & Holding Information";
  return "Detention & Sheriff Information";
}

const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function MontanaCoverage({ compact = false }: { compact?: boolean }) {
  // Keep prerendered search disabled until React attaches its change handler.
  const isInteractive = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  const [selectedCounty, setSelectedCounty] = useState<CountyName>("Yellowstone");
  const [query, setQuery] = useState("");
  const [selectedFacilityId, setSelectedFacilityId] = useState("yellowstone-county-detention-facility");
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [emailReady, setEmailReady] = useState(false);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const firstFieldRef = useRef<HTMLInputElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const matches = useMemo(() => {
    const cleanQuery = query.toLowerCase().trim();
    if (!cleanQuery) return [];
    return COUNTIES.filter((county) => county.toLowerCase().includes(cleanQuery));
  }, [query]);
  const countyDetention = getCountyDetention(selectedCounty);
  const selectedCityGuide = CITY_GUIDES.find(
    (guide) => guide.county === selectedCounty + " County",
  );
  const selectedFacility = countyDetention.facilities.find(
    (facility) => facility.id === selectedFacilityId,
  );

  function chooseCounty(county: CountyName) {
    const nextFacilities = getCountyDetention(county).facilities;
    setSelectedCounty(county);
    setQuery(county);
    setSelectedFacilityId(nextFacilities[0]?.id ?? "");
  }

  function openIntake() {
    returnFocusRef.current = document.activeElement as HTMLElement;
    setEmailReady(false);
    setIntakeOpen(true);
  }

  function closeIntake() {
    setIntakeOpen(false);
  }

  function prepareEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const message = [
      "Hi Northwest Bail Bonds — I’m trying to locate or ask about someone in custody.",
      `Person: ${data.get("personName") || "Not provided"}`,
      `County: ${selectedCounty} County`,
      `Resource or facility: ${selectedFacility?.name || "Please help me confirm the facility"}`,
      `My name: ${data.get("callerName") || "Not provided"}`,
      `Best callback: ${data.get("callback") || "Not provided"}`,
      `Bond amount: ${data.get("bondAmount") || "Not sure"}`,
    ].join("\n");

    const subject = `Custody inquiry — ${selectedCounty} County`;
    setEmailReady(true);
    window.location.href = `mailto:${EMAIL_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  }

  useEffect(() => {
    if (!intakeOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = returnFocusRef.current;
    const previousOverflow = document.body.style.overflow;
    // The portal is a body sibling so the underlying page can be made inert.
    const background = Array.from(document.body.children)
      .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== backdropRef.current)
      .map((element) => ({ element, inert: element.inert }));
    background.forEach(({ element }) => { element.inert = true; });
    document.body.style.overflow = "hidden";
    firstFieldRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIntakeOpen(false);
      }
      if (event.key !== "Tab") return;
      const controls = Array.from(dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
      )).filter((element) => element.getClientRects().length > 0);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const keepFocusInside = (event: FocusEvent) => {
      if (event.target instanceof Node && !dialog.contains(event.target)) firstFieldRef.current?.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", keepFocusInside);
    return () => {
      document.body.style.overflow = previousOverflow;
      background.forEach(({ element, inert }) => { element.inert = inert; });
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", keepFocusInside);
      if (opener?.isConnected) opener.focus();
    };
  }, [intakeOpen]);

  return (
    <section className={`coverage-section ${compact ? "coverage-compact" : ""}`} id="coverage">
      <div className="coverage-copy">
        <h2>{compact ? "Serving all 56 Montana counties" : "Find your Montana county"}</h2>
        <p>
          Search for a county or choose it directly on the map. The highlighted
          boundary shows the county you selected—not an estimated nearby hub.
        </p>
        {compact && (
          <figure className="coverage-landmark">
            <img
              src="/images/regions/northwest-bail-bonds-glacier-wild-goose-island.webp"
              alt="Wild Goose Island on Saint Mary Lake in Glacier National Park, representing Northwest Bail Bonds' Missoula, Kalispell, and Western Montana service area."
              title="Missoula, Kalispell & Western Montana Service Area"
              width="1254"
              height="1254"
              loading="lazy"
              decoding="async"
            />
            <figcaption>Glacier National Park · Western Montana</figcaption>
          </figure>
        )}
        <div className="selected-place" aria-live="polite">
          <span>County selected</span>
          <strong>{selectedCounty} County</strong>
          <small>{selectedCounty === "Yellowstone" ? "Billings home county" : "Montana statewide service area"}</small>
        </div>
        <a className="coverage-call" href={`tel:${PHONE_LINK}`}>Ask about {selectedCounty} County <span>→</span></a>
        {selectedCityGuide && (
          <a className="coverage-city-link" href={"/locations/" + selectedCityGuide.slug}>
            {selectedCityGuide.city} bail bonds guide <span>→</span>
          </a>
        )}
      </div>

      <div className="map-panel">
        <div className="montana-map">
          <svg viewBox="0 0 900 480" role="group" aria-labelledby="map-title map-description">
            <title id="map-title">Interactive map of Montana counties</title>
            <desc id="map-description">All 56 Montana county boundaries. Choose a county to highlight it and confirm the service area.</desc>
            <path className="state-outline" d={MONTANA_STATE_OUTLINE} />
            <g className="county-shapes">
              {MONTANA_COUNTY_PATHS.map((county) => (
                <path
                  key={county.fips}
                  className={selectedCounty === county.name ? "county-shape active" : "county-shape"}
                  d={county.path ?? undefined}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${county.name} County`}
                  aria-pressed={selectedCounty === county.name}
                  onClick={() => chooseCounty(county.name as CountyName)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      chooseCounty(county.name as CountyName);
                    }
                  }}
                />
              ))}
            </g>
          </svg>
          <span className="map-caption">County boundaries from U.S. Census cartographic data</span>
        </div>

        <div className="county-search">
          <label htmlFor="county-search">Find your Montana county</label>
          <div className="county-search-row">
            <input
              id="county-search"
              type="search"
              disabled={!isInteractive}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search Yellowstone, Gallatin, Missoula…"
              autoComplete="off"
            />
            {(query || selectedCounty !== "Yellowstone") && (
              <button type="button" className="clear-county" onClick={() => { chooseCounty("Yellowstone"); setQuery(""); }}>
                Reset
              </button>
            )}
          </div>
          <div className="county-results" aria-live="polite">
            {!query.trim() && <p>Type a county name or choose one of the 56 county shapes above.</p>}
            {query.trim() && matches.length > 0 && matches.map((county) => (
              <button
                type="button"
                key={county}
                className={selectedCounty === county ? "active" : ""}
                onClick={() => chooseCounty(county)}
              >
                <strong>{county} County</strong>
                <span>Show on map</span>
              </button>
            ))}
            {query.trim() && !matches.length && <p>No county match. Call {PHONE_DISPLAY} and we can help identify the location.</p>}
          </div>
        </div>

        <div className="detention-directory" aria-live="polite">
          <div className="detention-heading">
            <div>
              <span>Selected county</span>
              <h3>Jail and detention resources for {selectedCounty} County</h3>
            </div>
          </div>

          {countyDetention.facilities.length > 0 ? (
            <div className="facility-list" role="radiogroup" aria-label={`Jail and detention resources for ${selectedCounty} County`}>
              {countyDetention.facilities.map((facility) => (
                <article
                                  className={selectedFacilityId === facility.id ? "facility-card selected" : "facility-card"}
                                  key={facility.id}
                                  onClick={() => setSelectedFacilityId(facility.id)}
                                >
                                  <button
                                    type="button"
                                    role="radio"
                                    tabIndex={selectedFacilityId === facility.id ? 0 : -1}
                                    aria-checked={selectedFacilityId === facility.id}
                                    aria-label={`Select ${facility.name}`}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setSelectedFacilityId(facility.id);
                                    }}
                                    onKeyDown={(event) => {
                                      const directions: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
                                      if (!(event.key in directions) && event.key !== "Home" && event.key !== "End") return;
                                      event.preventDefault();
                                      const facilities = countyDetention.facilities;
                                      const index = facilities.findIndex((item) => item.id === facility.id);
                                      const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? facilities.length - 1 : (index + directions[event.key] + facilities.length) % facilities.length;
                                      setSelectedFacilityId(facilities[nextIndex].id);
                                      event.currentTarget.closest('[role="radiogroup"]')?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[nextIndex]?.focus();
                                    }}
                                  >
                                    <span>{facility.kind}</span>
                                  </button>
                                  {(() => {
                                    const jailPage = hasJailGuide(facility.id) ? "/jails/" + facility.id : null;
                                    const locationPage = selectedCityGuide ? "/locations/" + selectedCityGuide.slug : null;
                                    const nameHref = jailPage ?? locationPage;
                                    return nameHref ? (
                                      <a className="facility-name-link" href={nameHref}>
                                        <strong>{facility.name}</strong><span>→</span>
                                      </a>
                                    ) : (
                                      <strong className="facility-name-static">{facility.name}</strong>
                                    );
                                  })()}
                                  {(facility.city || facility.phone) && (
                                    <small>
                                      {facility.city ? `${facility.city}, Montana` : ""}
                                      {facility.city && facility.phone ? " · " : ""}
                                      {facility.phone || ""}
                                    </small>
                                  )}
                                  {facility.note && <small>{facility.note}</small>}
                  {(facility.rosterUrl || facility.officialUrl) && (
                    <div className="facility-links">
                      {facility.rosterUrl && (
                        <a href={facility.rosterUrl} target="_blank" rel="noreferrer">Search Current Inmates ↗</a>
                      )}
                      {facility.officialUrl && facility.officialUrl !== facility.rosterUrl && (
                        <a href={facility.officialUrl} target="_blank" rel="noreferrer">{getOfficialLinkLabel(facility)} ↗</a>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="facility-routing-note">
              <strong>Facility location needs to be confirmed</strong>
              <p>{countyDetention.routingNote}</p>
            </div>
          )}

          <div className="county-help-cta" id="county-help">
            <div className="county-help-copy">
              <span>Need help now?</span>
              <strong>Get help with a {selectedCounty} County bail bond</strong>
              <p>Call Northwest 24/7 or send the basic details you have. Joel and his team can help confirm the next step.</p>
            </div>
            <div className="county-help-actions">
              <a href={`tel:${PHONE_LINK}`}>Call {PHONE_DISPLAY}</a>
              <button type="button" onClick={openIntake}>Contact Joel now <span>→</span></button>
            </div>
          </div>
          <p className="directory-disclaimer">
            Facility assignments and rosters can change. Confirm custody before relying on this directory.
            Tribal, federal, juvenile, and state-prison custody may follow different release procedures.
          </p>
        </div>
        {compact && <a className="map-more" href="/service-areas">Open the full county guide <span>→</span></a>}
      </div>

      {intakeOpen && createPortal(
        <div
          ref={backdropRef}
          className="custody-intake-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              // Avoid the browser moving focus to the backdrop after restoration.
              event.preventDefault();
              closeIntake();
            }
          }}
        >
          <section
            ref={dialogRef}
            tabIndex={-1}
            className="custody-intake"
            role="dialog"
            aria-modal="true"
            aria-labelledby="custody-intake-title"
            aria-describedby="custody-intake-description"
          >
            <button className="custody-intake-close" type="button" onClick={closeIntake} aria-label="Close custody inquiry form">×</button>
            <div className="custody-intake-heading">
              <span>Email Northwest</span>
              <h2 id="custody-intake-title">Ask about someone in custody</h2>
              <p id="custody-intake-description">
                Tell us who is in custody. Northwest can help confirm the county, facility, and next step.
              </p>
            </div>
            <div className="custody-intake-location">
              <span>County</span>
              <strong>{selectedCounty} County</strong>
              <span>Resource / facility</span>
              <strong>{selectedFacility?.name || "To be confirmed by Northwest"}</strong>
            </div>
            <form onSubmit={prepareEmail}>
              <label>
                Person&apos;s full legal name
                <input ref={firstFieldRef} name="personName" autoComplete="off" required placeholder="First and last name" />
              </label>
              <div className="custody-intake-row">
                <label>
                  Your name <small>Optional</small>
                  <input name="callerName" autoComplete="name" placeholder="First and last name" />
                </label>
                <label>
                  Best callback number
                  <input name="callback" type="tel" autoComplete="tel" required placeholder="(406) 555-0000" />
                </label>
              </div>
              <label>
                Bond amount <small>Optional</small>
                <input name="bondAmount" inputMode="decimal" placeholder="It’s okay if you don’t know" />
              </label>
              <button type="submit">Ask Northwest for help <span>→</span></button>
              <p className="custody-intake-privacy" aria-live="polite">
                {emailReady
                  ? "Review your message, then send it when you are ready."
                  : "Do not include charges, Social Security numbers, banking details, or other sensitive information."}
              </p>
            </form>
          </section>
        </div>,
        document.body,
      )}
    </section>
  );
}
