"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { inputClassName } from "@/components/ui/primitives";

export const INDIAN_CITIES = [
  "Chennai",
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "Pune",
  "Kochi",
  "Coimbatore",
  "Madurai",
  "Tiruchirappalli",
  "Salem",
  "Kolkata",
  "Ahmedabad",
  "Jaipur",
  "Goa",
  "Chandigarh",
  "Lucknow",
  "Indore",
  "Surat",
  "Nagpur",
  "Mysuru",
  "Thiruvananthapuram",
  "Visakhapatnam",
  "Bhopal",
  "Bhubaneswar",
  "Guwahati",
  "Noida",
  "Gurugram",
  "Vadodara",
  "Nashik",
  "Vellore",
  "Erode",
  "Tirunelveli",
  "Mangaluru",
  "Kozhikode",
  "Thrissur",
  "Udaipur",
  "Jodhpur",
  "Varanasi",
  "Patna",
];

interface CitySelectProps {
  value: string;
  onChange: (city: string) => void;
  placeholder?: string;
  required?: boolean;
  ariaLabel?: string;
  inputClassNameOverride?: string;
}

export function CitySelect({
  value,
  onChange,
  placeholder = "Search or select city",
  required = false,
  ariaLabel = "City",
  inputClassNameOverride,
}: CitySelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery(value);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return INDIAN_CITIES;
    return INDIAN_CITIES.filter((city) => city.toLowerCase().includes(q));
  }, [query]);

  const exactMatch = filtered.some(
    (city) => city.toLowerCase() === query.trim().toLowerCase()
  );

  function selectCity(city: string) {
    onChange(city);
    setQuery(city);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-autocomplete="list"
          required={required}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className={`${inputClassNameOverride ?? inputClassName} pr-8`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle city dropdown"
          onClick={() => setOpen((prev) => !prev)}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-[var(--text-ash)]"
        >
          {open ? "▲" : "▼"}
        </button>
      </div>

      {open ? (
        <ul
          role="listbox"
          className="absolute z-50 mt-1.5 max-h-52 w-full overflow-y-auto rounded-[12px] border border-[var(--border-glass)] bg-[var(--surface-paper)] p-1.5 shadow-sm"
        >
          {filtered.map((city) => {
            const selected = city.toLowerCase() === value.trim().toLowerCase();
            return (
              <li key={city} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => selectCity(city)}
                  className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm transition ${
                    selected
                      ? "bg-[var(--surface-obsidian)] font-medium text-[var(--text-on-dark)]"
                      : "text-[var(--text-ink)] hover:bg-[var(--surface-bone)]"
                  }`}
                >
                  <span>{city}</span>
                  {selected ? <span className="text-xs">✓</span> : null}
                </button>
              </li>
            );
          })}

          {query.trim().length >= 2 && !exactMatch ? (
            <li>
              <button
                type="button"
                onClick={() => selectCity(query.trim())}
                className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm text-[var(--text-ink)] hover:bg-[var(--surface-bone)]"
              >
                <span>Use &ldquo;{query.trim()}&rdquo;</span>
                <span className="text-xs text-[var(--text-ash)]">Custom</span>
              </button>
            </li>
          ) : null}

          {filtered.length === 0 && query.trim().length < 2 ? (
            <li className="px-3 py-2 text-xs text-[var(--text-ash)]">
              Type a city name...
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
