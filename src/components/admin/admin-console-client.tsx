"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BlogMarkdown } from "@/lib/blog/markdown";
import { calculateReadingTimeMinutes, slugifyBlogTitle } from "@/lib/blog/utils";
import { CitySelect } from "@/components/ui/city-select";
import { resetCachedClientRole } from "@/components/layout/app-shell";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Field,
  inputClassName,
} from "@/components/ui/primitives";

type AdminTab =
  | "dashboard"
  | "organisers"
  | "events"
  | "official"
  | "blogs"
  | "users"
  | "audit";

interface AdminCounts {
  organisersTotal: number;
  organisersPending: number;
  organisersVerified: number;
  usersTotal: number;
  organiserUsers: number;
  workersTotal: number;
  eventsTotal: number;
  eventsPublished: number;
  blogsPublished: number;
  openIncidents: number;
}

interface AdminOrg {
  id: string;
  name: string;
  city: string;
  status: "pending" | "verified" | "suspended";
  verificationNotes: string;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt?: string | null;
  eventsCount?: number;
  publishedEventsCount?: number;
  membersCount?: number;
  owner?: {
    id: string | null;
    name: string;
    city: string;
    email: string | null;
    emailVerified: boolean;
    phone: string | null;
    isActive: boolean;
  };
}

interface AdminEvent {
  id: string;
  orgId: string;
  orgName: string;
  title: string;
  city: string;
  category: string;
  description: string;
  payType: string;
  status: string;
  isVolunteer: boolean;
  roleTitle: string;
  headcount: number;
  payAmountInr: number | null;
  createdAt: string;
}

interface AdminUser {
  id: string;
  displayName: string;
  city: string;
  isAdmin: boolean;
  isActive: boolean;
  accountType: "admin" | "organiser" | "team_leader" | "worker";
  orgRole: string | null;
  orgName: string | null;
  createdAt: string;
}

interface AdminBlog {
  id: string;
  slug: string;
  title: string;
  tag: string;
  excerpt: string;
  body: string[];
  coverImageUrl: string | null;
  coverAlt?: string;
  authorName?: string;
  audience?: "both" | "workers" | "agencies";
  cityTag?: string;
  focusKeyword?: string;
  seoTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  noindex?: boolean;
  published: boolean;
  publishedAt: string;
  updatedAt?: string;
}

interface AdminAuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

const CATEGORIES = [
  "Corporate",
  "Weddings",
  "Tech",
  "Concerts",
  "Catering",
  "Sports",
  "Promotions",
] as const;

const STATUS_TONE: Record<string, "mint" | "lime" | "pink" | "neutral"> = {
  verified: "mint",
  published: "mint",
  pending: "lime",
  draft: "lime",
  closed: "neutral",
  suspended: "pink",
  cancelled: "pink",
};

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function sameDayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function NavIcon({ id }: { id: AdminTab }) {
  const cls = "h-4 w-4 shrink-0";
  switch (id) {
    case "dashboard":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "organisers":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21h18" />
          <path d="M5 21V7l7-4 7 4v14" />
          <path d="M9 21v-4h6v4" />
        </svg>
      );
    case "events":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "official":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
    case "blogs":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case "users":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "audit":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
  }
}

export function AdminConsoleClient({
  adminEmail = "creworadmin@gmail.com",
  adminName = "Admin",
}: {
  adminEmail?: string;
  adminName?: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [globalSearch, setGlobalSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [calendarOffset, setCalendarOffset] = useState(0);

  const [counts, setCounts] = useState<AdminCounts>({
    organisersTotal: 0,
    organisersPending: 0,
    organisersVerified: 0,
    usersTotal: 0,
    organiserUsers: 0,
    workersTotal: 0,
    eventsTotal: 0,
    eventsPublished: 0,
    blogsPublished: 0,
    openIncidents: 0,
  });
  const [organisations, setOrganisations] = useState<AdminOrg[]>([]);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [blogs, setBlogs] = useState<AdminBlog[]>([]);
  const [blogsAvailable, setBlogsAvailable] = useState(true);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);

  const [orgFilter, setOrgFilter] = useState<"all" | "pending" | "verified" | "suspended">("all");
  const [orgNotesDraft, setOrgNotesDraft] = useState<Record<string, string>>({});
  const [eventStatusFilter, setEventStatusFilter] = useState<
    "all" | "published" | "draft" | "closed" | "cancelled"
  >("all");
  const [userTypeFilter, setUserTypeFilter] = useState<
    "all" | "worker" | "organiser" | "admin"
  >("all");

  const [editingEvent, setEditingEvent] = useState<AdminEvent | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);

  const [offTitle, setOffTitle] = useState("");
  const [offCity, setOffCity] = useState("Bengaluru");
  const [offCategory, setOffCategory] = useState("Corporate");
  const [offPayType, setOffPayType] = useState<"paid" | "unpaid" | "ngo" | "for_cause">("paid");
  const [offRoleTitle, setOffRoleTitle] = useState("Event Crew");
  const [offHeadcount, setOffHeadcount] = useState("10");
  const [offPayAmount, setOffPayAmount] = useState("1000");
  const [offDressCode, setOffDressCode] = useState("");
  const [offDescription, setOffDescription] = useState("");
  const [offStatus, setOffStatus] = useState<"published" | "draft">("published");
  const [creatingOfficial, setCreatingOfficial] = useState(false);

  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [blogTitle, setBlogTitle] = useState("");
  const [blogSlug, setBlogSlug] = useState("");
  const [blogTag, setBlogTag] = useState("Operations");
  const [blogExcerpt, setBlogExcerpt] = useState("");
  const [blogBodyText, setBlogBodyText] = useState("");
  const [blogCoverUrl, setBlogCoverUrl] = useState<string | null>(null);
  const [blogCoverPublicId, setBlogCoverPublicId] = useState<string | null>(null);
  const [blogCoverAlt, setBlogCoverAlt] = useState("");
  const [blogAuthorName, setBlogAuthorName] = useState("Crewor Editorial Team");
  const [blogAudience, setBlogAudience] = useState<"both" | "workers" | "agencies">("both");
  const [blogCityTag, setBlogCityTag] = useState("");
  const [blogFocusKeyword, setBlogFocusKeyword] = useState("");
  const [blogSeoTitle, setBlogSeoTitle] = useState("");
  const [blogMetaDescription, setBlogMetaDescription] = useState("");
  const [blogCanonicalUrl, setBlogCanonicalUrl] = useState("");
  const [blogNoindex, setBlogNoindex] = useState(false);
  const [blogEditorMode, setBlogEditorMode] = useState<"write" | "preview">("write");
  const [blogPublished, setBlogPublished] = useState(true);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [savingBlog, setSavingBlog] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        counts?: AdminCounts;
        organisations?: AdminOrg[];
        events?: AdminEvent[];
        users?: AdminUser[];
        blogs?: AdminBlog[];
        blogsAvailable?: boolean;
        auditLogs?: AdminAuditLog[];
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not load admin dashboard.");
        return;
      }
      if (data.counts) setCounts(data.counts);
      setOrganisations(data.organisations ?? []);
      setEvents(data.events ?? []);
      setUsers(data.users ?? []);
      setBlogs(data.blogs ?? []);
      setBlogsAvailable(data.blogsAvailable !== false);
      setAuditLogs(data.auditLogs ?? []);
    } catch {
      setError("Network error while loading admin dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(false);
  }, [loadOverview]);

  const activityBars = useMemo(() => {
    const today = new Date();
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - i));
      return {
        key: sameDayKey(d),
        label: WEEKDAYS[d.getDay()] ?? "—",
        dateLabel: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        count: 0,
        events: 0,
        signups: 0,
      };
    });
    const byKey = new Map(days.map((d) => [d.key, d]));
    for (const evt of events) {
      const hit = byKey.get(sameDayKey(new Date(evt.createdAt)));
      if (hit) {
        hit.count += 1;
        hit.events += 1;
      }
    }
    for (const u of users) {
      const hit = byKey.get(sameDayKey(new Date(u.createdAt)));
      if (hit) {
        hit.count += 1;
        hit.signups += 1;
      }
    }
    for (const o of organisations) {
      const hit = byKey.get(sameDayKey(new Date(o.createdAt)));
      if (hit) hit.count += 1;
    }
    const maxVal = Math.max(1, ...days.map((d) => d.count));
    const peakIndex = days.reduce(
      (best, cur, idx, arr) => (cur.count >= (arr[best]?.count ?? 0) ? idx : best),
      days.length - 1
    );
    return { days, maxVal, peakIndex, total7d: days.reduce((s, d) => s + d.count, 0) };
  }, [events, users, organisations]);

  const calendarModel = useMemo(() => {
    const now = new Date();
    const viewDate = new Date(now.getFullYear(), now.getMonth() + calendarOffset, 1);
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstWeekday = viewDate.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const title = viewDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

    const activeDayKeys = new Set<string>();
    for (const e of events) activeDayKeys.add(sameDayKey(new Date(e.createdAt)));
    for (const b of blogs) activeDayKeys.add(sameDayKey(new Date(b.publishedAt)));

    const cells: Array<{ day: number | null; isToday: boolean; hasActivity: boolean }> = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, isToday: false, hasActivity: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const cellDate = new Date(year, month, d);
      const isToday =
        cellDate.getFullYear() === now.getFullYear() &&
        cellDate.getMonth() === now.getMonth() &&
        cellDate.getDate() === now.getDate();
      cells.push({
        day: d,
        isToday,
        hasActivity: activeDayKeys.has(sameDayKey(cellDate)),
      });
    }
    return { title, cells };
  }, [calendarOffset, events, blogs]);

  const filteredOrgs = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return organisations.filter((o) => {
      if (orgFilter !== "all" && o.status !== orgFilter) return false;
      if (!q) return true;
      return o.name.toLowerCase().includes(q) || o.city.toLowerCase().includes(q);
    });
  }, [organisations, orgFilter, globalSearch]);

  const filteredEvents = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return events.filter((e) => {
      if (eventStatusFilter !== "all" && e.status !== eventStatusFilter) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.orgName.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q)
      );
    });
  }, [events, eventStatusFilter, globalSearch]);

  const filteredUsers = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userTypeFilter !== "all" && u.accountType !== userTypeFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        (u.orgName ?? "").toLowerCase().includes(q)
      );
    });
  }, [users, userTypeFilter, globalSearch]);

  const pendingOrgs = useMemo(
    () => organisations.filter((o) => o.status === "pending"),
    [organisations]
  );

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      resetCachedClientRole();
      router.replace("/signin");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  async function handleOrgStatus(orgId: string, status: AdminOrg["status"], note = "") {
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/organisations/${encodeURIComponent(orgId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, verificationNotes: note }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not update organiser status.");
        return;
      }
      setNotice(
        status === "verified"
          ? "Organiser accepted and verified."
          : status === "suspended"
          ? "Organiser rejected / suspended."
          : "Organiser moved back to pending."
      );
      await loadOverview(true);
    } catch {
      setError("Network error while updating organiser.");
    }
  }

  async function handleSaveEventEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEvent) return;
    setSavingEvent(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/events/${encodeURIComponent(editingEvent.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editingEvent.title,
          city: editingEvent.city,
          category: editingEvent.category,
          description: editingEvent.description,
          payType: editingEvent.payType,
          status: editingEvent.status,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not update event.");
        return;
      }
      setEditingEvent(null);
      setNotice("Event updated successfully.");
      await loadOverview(true);
    } catch {
      setError("Network error while saving event.");
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleDeleteEvent(evt: AdminEvent) {
    const confirmed = window.confirm(
      `Permanently delete "${evt.title}" by ${evt.orgName}? This cannot be undone.`
    );
    if (!confirmed) return;
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/events/${encodeURIComponent(evt.id)}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not delete event.");
        return;
      }
      setNotice(`Deleted "${evt.title}".`);
      await loadOverview(true);
    } catch {
      setError("Network error while deleting event.");
    }
  }

  async function handleCreateOfficialEvent(e: React.FormEvent) {
    e.preventDefault();
    setCreatingOfficial(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: offTitle,
          city: offCity,
          category: offCategory,
          payType: offPayType,
          roleTitle: offRoleTitle,
          headcount: Number(offHeadcount) || 10,
          payAmountInr: offPayType === "paid" ? Number(offPayAmount) || 0 : 0,
          dressCode: offDressCode,
          description: offDescription,
          status: offStatus,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not publish official Crewor event.");
        return;
      }
      setOffTitle("");
      setOffDescription("");
      setOffDressCode("");
      setNotice("Crewor Official event published to Supabase.");
      setTab("events");
      await loadOverview(true);
    } catch {
      setError("Network error while creating official event.");
    } finally {
      setCreatingOfficial(false);
    }
  }

  function resetBlogForm() {
    setEditingBlogId(null);
    setBlogTitle("");
    setBlogSlug("");
    setBlogTag("Operations");
    setBlogExcerpt("");
    setBlogBodyText("");
    setBlogCoverUrl(null);
    setBlogCoverPublicId(null);
    setBlogCoverAlt("");
    setBlogAuthorName("Crewor Editorial Team");
    setBlogAudience("both");
    setBlogCityTag("");
    setBlogFocusKeyword("");
    setBlogSeoTitle("");
    setBlogMetaDescription("");
    setBlogCanonicalUrl("");
    setBlogNoindex(false);
    setBlogEditorMode("write");
    setBlogPublished(true);
  }

  function startEditBlog(post: AdminBlog) {
    setEditingBlogId(post.id);
    setBlogTitle(post.title);
    setBlogSlug(post.slug);
    setBlogTag(post.tag);
    setBlogExcerpt(post.excerpt);
    setBlogBodyText(post.body.join("\n\n"));
    setBlogCoverUrl(post.coverImageUrl);
    setBlogCoverPublicId(null);
    setBlogCoverAlt(post.coverAlt ?? "");
    setBlogAuthorName(post.authorName || "Crewor Editorial Team");
    setBlogAudience(post.audience ?? "both");
    setBlogCityTag(post.cityTag ?? "");
    setBlogFocusKeyword(post.focusKeyword ?? "");
    setBlogSeoTitle(post.seoTitle ?? "");
    setBlogMetaDescription(post.metaDescription ?? "");
    setBlogCanonicalUrl(post.canonicalUrl ?? "");
    setBlogNoindex(Boolean(post.noindex));
    setBlogEditorMode("write");
    setBlogPublished(post.published);
    setTab("blogs");
  }

  function insertMarkdownSnippet(snippet: string) {
    const el = bodyTextareaRef.current;
    if (!el) {
      setBlogBodyText((prev) => (prev ? `${prev}\n${snippet}` : snippet));
      return;
    }
    const start = el.selectionStart ?? blogBodyText.length;
    const end = el.selectionEnd ?? blogBodyText.length;
    const next = `${blogBodyText.slice(0, start)}${snippet}${blogBodyText.slice(end)}`;
    setBlogBodyText(next);
    setBlogEditorMode("write");
    window.setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 0);
  }

  async function handleBlogCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingCover(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/blogs/cover", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        publicId?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.url) {
        setError(data.error ?? "Could not upload cover image.");
        return;
      }
      setBlogCoverUrl(data.url);
      setBlogCoverPublicId(data.publicId ?? null);
      setNotice("Cover image converted to WebP & uploaded to Cloudinary.");
    } catch {
      setError("Network error while uploading cover image.");
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSaveBlog(e: React.FormEvent) {
    e.preventDefault();
    const paragraphs = blogBodyText
      .split(/\n{2,}|\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (paragraphs.length === 0) {
      setError("Write at least one paragraph for the blog body.");
      return;
    }

    setSavingBlog(true);
    setNotice(null);
    setError(null);
    try {
      const endpoint = editingBlogId
        ? `/api/admin/blogs/${encodeURIComponent(editingBlogId)}`
        : "/api/admin/blogs";
      const method = editingBlogId ? "PATCH" : "POST";

      const payload: Record<string, unknown> = {
        title: blogTitle,
        tag: blogTag,
        excerpt: blogExcerpt,
        body: paragraphs,
        coverAlt: blogCoverAlt,
        authorName: blogAuthorName || "Crewor Editorial Team",
        audience: blogAudience,
        cityTag: blogCityTag,
        focusKeyword: blogFocusKeyword,
        seoTitle: blogSeoTitle,
        metaDescription: blogMetaDescription,
        canonicalUrl: blogCanonicalUrl,
        noindex: blogNoindex,
        published: blogPublished,
      };
      if (!editingBlogId) payload.slug = blogSlug;
      if (blogCoverUrl !== undefined) payload.coverImageUrl = blogCoverUrl;
      if (blogCoverPublicId) payload.coverImagePublicId = blogCoverPublicId;

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not save blog post.");
        return;
      }
      setNotice(
        editingBlogId
          ? "Blog post updated — /welcome and /blog refreshed."
          : "Blog post published live to /welcome and /blog!"
      );
      resetBlogForm();
      await loadOverview(true);
    } catch {
      setError("Network error while saving blog post.");
    } finally {
      setSavingBlog(false);
    }
  }

  async function handleDeleteBlog(post: AdminBlog) {
    const confirmed = window.confirm(`Delete blog post "${post.title}"?`);
    if (!confirmed) return;
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/blogs/${encodeURIComponent(post.id)}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not delete blog post.");
        return;
      }
      setNotice(`Deleted "${post.title}".`);
      if (editingBlogId === post.id) resetBlogForm();
      await loadOverview(true);
    } catch {
      setError("Network error while deleting blog post.");
    }
  }

  const navItems: Array<{ id: AdminTab; label: string; badge?: number }> = [
    { id: "dashboard", label: "Dashboard" },
    { id: "organisers", label: "Organisers", badge: counts.organisersPending || undefined },
    { id: "events", label: "All Events", badge: counts.eventsTotal || undefined },
    { id: "official", label: "Crewor Event" },
    { id: "blogs", label: "Blogs", badge: counts.blogsPublished || undefined },
    { id: "users", label: "Users" },
    { id: "audit", label: "Audit Log" },
  ];

  const activeBarIdx = hoveredDay !== null ? hoveredDay : activityBars.peakIndex;
  const activeBar = activityBars.days[activeBarIdx];

  return (
    /* Full-window edge-to-edge layout — zero outer background or frame */
    <div className="flex min-h-dvh w-full flex-col bg-[var(--surface-canvas)] text-[var(--text-ink)] lg:flex-row">
      {/* LEFT CLEAN WHITE STUDIO SIDEBAR (Minimal Linear/Notion feel, same structure) */}
      <aside className="hidden w-[236px] shrink-0 flex-col justify-between border-r border-[var(--border-hairline)] bg-[var(--surface-paper)] p-4 text-[var(--text-ink)] lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <div className="space-y-6">
          <Link href="/welcome" className="flex items-center justify-between gap-2 px-2 pt-2">
            <Image
              src="/brand/crewor-wordmark-dark.svg"
              alt="Crewor"
              width={114}
              height={23}
              priority
            />
            <span className="rounded-full bg-[var(--accent-mint-soft)] px-2 py-0.5 text-[10px] font-semibold text-[#14532d]">
              Admin
            </span>
          </Link>

          <nav aria-label="Admin navigation" className="space-y-1">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left text-[13px] font-medium transition ${
                    active
                      ? "bg-[var(--surface-canvas)] text-[var(--text-ink)]"
                      : "text-[var(--text-ash)] hover:bg-[var(--surface-canvas)]/70 hover:text-[var(--text-ink)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition ${
                        active ? "bg-[var(--accent-mint)]" : "bg-transparent"
                      }`}
                    />
                    <NavIcon id={item.id} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        active
                          ? "bg-[var(--accent-mint-soft)] text-[#14532d]"
                          : "bg-[var(--surface-canvas)] text-[var(--text-ash)]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2">
          <Link
            href="/welcome"
            className="group relative block overflow-hidden rounded-[18px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3.5 text-[var(--text-ink)] transition hover:border-[var(--accent-mint)]/50"
          >
            <div
              aria-hidden="true"
              className="bg-crewor-aurora pointer-events-none absolute inset-x-0 top-0 h-1.5 opacity-80"
            />
            <span className="absolute top-3.5 right-3 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-white text-[11px] font-medium text-[var(--text-ink)] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              ↗
            </span>
            <p className="inline-flex items-center gap-1.5 pt-1 text-[10px] font-medium tracking-wider text-[var(--text-ash)] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-mint)]" />
              Free-tier safe
            </p>
            <p className="font-display mt-1 text-sm leading-tight font-semibold">
              View live /welcome
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-ash)]">
              ISR cached · Cloudinary
            </p>
          </Link>

          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            className="w-full rounded-[12px] border border-[var(--border-hairline)] bg-white py-2 text-xs font-medium text-[var(--text-ash)] transition hover:border-[var(--surface-obsidian)]/30 hover:text-[var(--text-ink)] disabled:opacity-50"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA (fills rest of browser window) */}
      <main className="flex min-w-0 flex-1 flex-col gap-4 p-3 sm:p-5 lg:p-6">
        {/* Top Greeting Header */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text-ink)] sm:text-[26px]">
                Welcome back, {adminName}
              </h1>
              <p className="text-xs text-[var(--text-ash)]">
                {adminEmail} · Crewor Platform Control Center
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium lg:hidden"
            >
              Sign out
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search orgs, events, users..."
                className="w-full rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] py-2 pr-3.5 pl-9 text-xs text-[var(--text-ink)] placeholder:text-[var(--text-ash)] focus:border-[var(--surface-obsidian)] focus:outline-none"
              />
              <svg
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-ash)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </div>

            <button
              type="button"
              disabled={refreshing || loading}
              onClick={() => void loadOverview(true)}
              title="Refresh live Supabase data"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)] disabled:opacity-50"
            >
              <svg
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
            </button>

            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--accent-volt)] font-display text-xs font-semibold text-[#14532d]"
              title={adminEmail}
            >
              CA
            </div>
          </div>
        </header>

        {/* Mobile Horizontal Pill Nav */}
        <nav
          aria-label="Mobile admin navigation"
          className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden"
        >
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                  active
                    ? "border border-[var(--accent-mint)]/50 bg-[var(--accent-mint-soft)] text-[#14532d]"
                    : "border border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)]"
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined ? (
                  <span className="rounded-full bg-[var(--accent-pink-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[#831843]">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Status banners */}
        {error ? <ErrorState message={error} /> : null}
        {notice ? (
          <div className="rounded-[18px] border border-[var(--accent-mint)] bg-[var(--accent-mint-soft)] px-4 py-2.5 text-xs font-medium text-[#14532d]">
            {notice}
          </div>
        ) : null}

        {/* ============= TAB 0: DASHBOARD BENTO ============= */}
        {tab === "dashboard" ? (
          <div className="grid flex-1 grid-cols-1 gap-4 xl:grid-cols-[1fr_292px]">
            <div className="min-w-0 space-y-4">
              <section className="space-y-2.5">
                <div className="flex items-center justify-between px-0.5">
                  <h2 className="font-display text-sm font-semibold text-[var(--text-ink)]">
                    Platform Snapshot
                  </h2>
                  <span className="text-[11px] font-medium text-[var(--text-ash)]">
                    Live Supabase
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setTab("organisers")}
                    className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-4 text-left transition hover:border-[var(--surface-obsidian)]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-pink-soft)] text-[var(--text-ink)]">
                        <NavIcon id="organisers" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold">Organisers</p>
                        <p className="text-[11px] text-[var(--text-ash)]">
                          {loading ? "—" : `${counts.organisersTotal} total`}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-[11px]">
                      <div>
                        <p className="text-[var(--text-ash)]">Pending</p>
                        <p className="font-display text-sm font-semibold">
                          {loading ? "—" : counts.organisersPending}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[var(--text-ash)]">Verified</p>
                        <p className="font-display text-sm font-semibold text-[#15803d]">
                          {loading ? "—" : counts.organisersVerified}
                        </p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab("users")}
                    className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-4 text-left transition hover:border-[var(--surface-obsidian)]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-mint-soft)] text-[var(--text-ink)]">
                        <NavIcon id="users" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold">Users &amp; Crew</p>
                        <p className="text-[11px] text-[var(--text-ash)]">
                          {loading ? "—" : `${counts.usersTotal} registered`}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-[11px]">
                      <div>
                        <p className="text-[var(--text-ash)]">Crew</p>
                        <p className="font-display text-sm font-semibold">
                          {loading ? "—" : counts.workersTotal}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[var(--text-ash)]">Org Staff</p>
                        <p className="font-display text-sm font-semibold">
                          {loading ? "—" : counts.organiserUsers}
                        </p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab("events")}
                    className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-4 text-left transition hover:border-[var(--surface-obsidian)]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-bone)] text-[var(--text-ink)]">
                        <NavIcon id="events" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold">Events</p>
                        <p className="text-[11px] text-[var(--text-ash)]">
                          {loading ? "—" : `${counts.eventsTotal} total`}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-[11px]">
                      <div>
                        <p className="text-[var(--text-ash)]">Live</p>
                        <p className="font-display text-sm font-semibold text-[#15803d]">
                          {loading ? "—" : counts.eventsPublished}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[var(--text-ash)]">Safety</p>
                        <p className="font-display text-sm font-semibold">
                          {loading ? "—" : counts.openIncidents}
                        </p>
                      </div>
                    </div>
                  </button>
                </div>
              </section>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.25fr_1fr]">
                <section className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-semibold">Platform Activity</h3>
                      <p className="mt-0.5 text-[11px] text-[var(--text-ash)]">
                        <span className="font-semibold text-[#15803d]">
                          {activityBars.total7d} new
                        </span>{" "}
                        records in the last 7 days
                      </p>
                    </div>
                    <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 py-1 text-[11px] font-medium">
                      Weekly
                    </span>
                  </div>

                  <div className="relative mt-6 pt-8">
                    {activeBar ? (
                      <div className="absolute top-0 right-2 rounded-[12px] border border-[var(--accent-mint)]/35 bg-[var(--accent-volt-soft)] px-3 py-1.5 text-[10px] text-[var(--text-ink)] shadow-sm">
                        <p className="font-semibold text-[#14532d]">
                          {activeBar.count} total ({activeBar.events} evt · {activeBar.signups} usr)
                        </p>
                        <p className="text-[var(--text-ash)]">{activeBar.dateLabel}</p>
                      </div>
                    ) : null}

                    <div className="grid h-[150px] grid-cols-7 items-end gap-2 border-b border-[var(--border-hairline)] pb-2">
                      {activityBars.days.map((d, idx) => {
                        const highlighted = idx === activeBarIdx;
                        const heightPct =
                          d.count === 0
                            ? 10
                            : Math.max(18, Math.round((d.count / activityBars.maxVal) * 100));
                        return (
                          <button
                            key={d.key}
                            type="button"
                            onMouseEnter={() => setHoveredDay(idx)}
                            onFocus={() => setHoveredDay(idx)}
                            onMouseLeave={() => setHoveredDay(null)}
                            aria-label={`${d.dateLabel}: ${d.count} records`}
                            className="group flex h-full flex-col items-center justify-end gap-1"
                          >
                            <span
                              className={`w-2.5 rounded-full transition-all duration-200 ${
                                highlighted
                                  ? "bg-[var(--accent-mint)]"
                                  : d.count === 0
                                  ? "bg-[var(--surface-bone)]"
                                  : "bg-[var(--surface-obsidian)]/60 group-hover:bg-[var(--accent-mint)]/70"
                              }`}
                              style={{ height: `${heightPct}%` }}
                            />
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-2 grid grid-cols-7 text-center text-[11px] text-[var(--text-ash)]">
                      {activityBars.days.map((d, idx) => (
                        <span
                          key={d.key}
                          className={idx === activeBarIdx ? "font-semibold text-[var(--text-ink)]" : ""}
                        >
                          {d.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold">Pending Review</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setOrgFilter("pending");
                        setTab("organisers");
                      }}
                      className="text-[11px] font-medium text-[var(--text-ash)] hover:text-[var(--text-ink)]"
                    >
                      View all
                    </button>
                  </div>

                  {pendingOrgs.length === 0 ? (
                    <div className="flex h-[170px] flex-col items-center justify-center rounded-[16px] bg-[var(--surface-canvas)] p-4 text-center">
                      <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-mint-soft)] text-sm">
                        ✓
                      </span>
                      <p className="text-xs font-medium">All caught up</p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-ash)]">
                        No pending organiser approvals right now.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {pendingOrgs.slice(0, 4).map((org, idx) => {
                        const chipBg =
                          idx % 3 === 0
                            ? "bg-[var(--accent-pink-soft)]"
                            : idx % 3 === 1
                            ? "bg-[var(--accent-mint-soft)]"
                            : "bg-[var(--surface-bone)]";
                        return (
                          <button
                            key={org.id}
                            type="button"
                            onClick={() => {
                              setOrgFilter("pending");
                              setTab("organisers");
                            }}
                            className="flex w-full items-center justify-between gap-2.5 rounded-[16px] bg-[var(--surface-canvas)] px-3 py-2.5 text-left transition hover:bg-[var(--accent-volt-soft)]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-xs font-semibold ${chipBg}`}
                              >
                                {org.name.slice(0, 2).toUpperCase()}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold">{org.name}</p>
                                <p className="truncate text-[11px] text-[var(--text-ash)]">
                                  {org.owner?.name ? `${org.owner.name} · ` : ""}{org.city}
                                </p>
                              </div>
                            </div>
                            <span className="text-sm text-[var(--text-ash)]">›</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              <section className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold">Recent Events</h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTab("events")}
                      className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 py-1 text-[11px] font-medium"
                    >
                      Manage all
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("official")}
                      aria-label="Create Crewor Official Event"
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--accent-mint)]/40 bg-[var(--accent-volt)] text-sm font-bold text-[#14532d] transition hover:bg-[var(--accent-mint-soft)]"
                    >
                      +
                    </button>
                  </div>
                </div>

                {events.length === 0 ? (
                  <p className="rounded-[16px] bg-[var(--surface-canvas)] p-6 text-center text-xs text-[var(--text-ash)]">
                    No events in Supabase yet. Click <strong>+</strong> to post a Crewor Official event.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {events.slice(0, 4).map((evt, idx) => (
                      <div
                        key={evt.id}
                        className="flex flex-col gap-2.5 rounded-[18px] bg-[var(--surface-canvas)] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-xs font-semibold ${
                              idx % 2 === 0
                                ? "bg-[var(--accent-pink-soft)]"
                                : "bg-[var(--accent-mint-soft)]"
                            }`}
                          >
                            {evt.category.slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[var(--text-ink)]">
                              {evt.title}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-ash)]">
                              {evt.orgName} · {evt.city}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <div className="text-left sm:text-right">
                            <p className="text-[11px] font-semibold">
                              {evt.headcount} spots
                            </p>
                            <p className="text-[10px] text-[var(--text-ash)]">
                              {evt.payType === "paid" && evt.payAmountInr
                                ? `₹${evt.payAmountInr.toLocaleString("en-IN")}`
                                : evt.payType}
                            </p>
                          </div>
                          <Badge tone={STATUS_TONE[evt.status] ?? "neutral"}>
                            {evt.status}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(evt);
                              setTab("events");
                            }}
                            className="rounded-full bg-[var(--surface-obsidian)] px-3 py-1 text-[11px] font-medium text-white"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-5 text-[var(--text-ink)]">
                <div
                  aria-hidden="true"
                  className="bg-crewor-aurora pointer-events-none absolute inset-x-0 top-0 h-2 opacity-85"
                />
                <div className="relative space-y-2.5 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-mint)]/25 bg-[var(--accent-volt-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[#14532d]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-mint)]" />
                    Crewor Official
                  </span>
                  <h3 className="font-display text-lg leading-snug font-semibold">
                    Launch an Official Event
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--text-ash)]">
                    Publish Crewor&apos;s own shifts directly to the live feed for verified crew.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("official")}
                    className="mt-1 inline-flex rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-ink)] transition hover:border-[var(--accent-mint)] hover:bg-[var(--accent-volt-soft)]"
                  >
                    + Create Event
                  </button>
                </div>
              </div>

              <section className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setCalendarOffset((o) => o - 1)}
                    aria-label="Previous month"
                    className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--surface-canvas)]"
                  >
                    ‹
                  </button>
                  <p className="font-display text-xs font-semibold">{calendarModel.title}</p>
                  <button
                    type="button"
                    onClick={() => setCalendarOffset((o) => o + 1)}
                    aria-label="Next month"
                    className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--surface-canvas)]"
                  >
                    ›
                  </button>
                </div>

                <div className="grid grid-cols-7 text-center text-[10px] font-medium text-[var(--text-ash)]">
                  {WEEKDAYS.map((w) => (
                    <span key={w} className="py-1">
                      {w[0]}
                    </span>
                  ))}
                </div>

                <div className="mt-1 grid grid-cols-7 gap-y-1 text-center text-[11px]">
                  {calendarModel.cells.map((cell, idx) => (
                    <div key={idx} className="flex flex-col items-center justify-center py-0.5">
                      {cell.day ? (
                        <span
                          className={`relative flex h-6 w-6 items-center justify-center rounded-full ${
                            cell.isToday
                              ? "border border-[var(--accent-mint)]/50 bg-[var(--accent-volt)] font-bold text-[#14532d]"
                              : "text-[var(--text-ink)]"
                          }`}
                        >
                          {cell.day}
                          {cell.hasActivity && !cell.isToday ? (
                            <span className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-[var(--accent-mint)]" />
                          ) : null}
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold">Live Blogs</h3>
                  <button
                    type="button"
                    onClick={() => {
                      resetBlogForm();
                      setTab("blogs");
                    }}
                    aria-label="Add blog post"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--accent-mint)]/40 bg-[var(--accent-volt)] text-sm font-bold text-[#14532d] transition hover:bg-[var(--accent-mint-soft)]"
                  >
                    +
                  </button>
                </div>

                {blogs.length === 0 ? (
                  <p className="rounded-[14px] bg-[var(--surface-canvas)] p-3 text-center text-[11px] text-[var(--text-ash)]">
                    {blogsAvailable ? "No posts yet." : "Run blog migration SQL."}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {blogs.slice(0, 3).map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => startEditBlog(post)}
                        className="flex w-full items-center justify-between gap-2 rounded-[14px] bg-[var(--surface-canvas)] px-3 py-2.5 text-left transition hover:bg-[var(--accent-volt-soft)]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">{post.title}</p>
                          <p className="text-[10px] text-[var(--text-ash)]">
                            {post.tag} · {formatDate(post.publishedAt)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            post.published
                              ? "bg-[var(--accent-mint-soft)] text-[#14532d]"
                              : "bg-[var(--accent-pink-soft)] text-[#831843]"
                          }`}
                        >
                          {post.published ? "Live" : "Draft"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : null}

        {/* ============= TAB 1: ORGANISERS ACCEPT / REJECT ============= */}
        {tab === "organisers" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-3.5">
              <h2 className="font-display text-base font-semibold">
                Organiser Verification ({filteredOrgs.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "pending", "verified", "suspended"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrgFilter(status)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition ${
                      orgFilter === status
                        ? "border-[var(--accent-mint)]/50 bg-[var(--accent-volt)] text-[#14532d]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)]"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrgs.length === 0 ? (
              <EmptyState
                title="No organisers match this filter"
                description="New agency signups appear here for accept or reject review."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                {filteredOrgs.map((org) => {
                  const noteDraft =
                    orgNotesDraft[org.id] !== undefined
                      ? orgNotesDraft[org.id]!
                      : org.verificationNotes;
                  return (
                    <div
                      key={org.id}
                      className="space-y-3.5 rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-5"
                    >
                      {/* Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-semibold">{org.name}</h3>
                            {org.name === "Crewor Official" ? (
                              <Badge tone="mint">Official</Badge>
                            ) : null}
                          </div>
                          <p className="text-xs text-[var(--text-ash)]">
                            {org.city} · Registered {formatDate(org.createdAt)}
                            {org.verifiedAt ? ` · Verified ${formatDate(org.verifiedAt)}` : ""}
                          </p>
                        </div>
                        <Badge tone={STATUS_TONE[org.status] ?? "neutral"}>{org.status}</Badge>
                      </div>

                      {/* Complete Organiser & Owner Details Grid */}
                      <div className="grid grid-cols-1 gap-2.5 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3.5 text-xs sm:grid-cols-2">
                        <div>
                          <p className="text-[10px] font-medium tracking-wide text-[var(--text-ash)] uppercase">
                            Owner name
                          </p>
                          <p className="mt-0.5 font-medium text-[var(--text-ink)]">
                            {org.owner?.name ?? "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-medium tracking-wide text-[var(--text-ash)] uppercase">
                            Owner city / status
                          </p>
                          <p className="mt-0.5 font-medium text-[var(--text-ink)]">
                            {org.owner?.city ?? "—"} ·{" "}
                            <span
                              className={
                                org.owner?.isActive !== false ? "text-[#15803d]" : "text-red-700"
                              }
                            >
                              {org.owner?.isActive !== false ? "Active" : "Deactivated"}
                            </span>
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-[10px] font-medium tracking-wide text-[var(--text-ash)] uppercase">
                            Owner email
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            {org.owner?.email ? (
                              <a
                                href={`mailto:${org.owner.email}`}
                                className="truncate font-mono text-[11px] font-medium text-[var(--text-ink)] hover:underline"
                              >
                                {org.owner.email}
                              </a>
                            ) : (
                              <span className="text-[var(--text-ash)]">Not available</span>
                            )}
                            {org.owner?.email ? (
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                  org.owner.emailVerified
                                    ? "bg-[var(--accent-mint-soft)] text-[#14532d]"
                                    : "bg-[var(--accent-pink-soft)] text-[#831843]"
                                }`}
                              >
                                {org.owner.emailVerified ? "Verified" : "Unverified"}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] font-medium tracking-wide text-[var(--text-ash)] uppercase">
                            Owner phone
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] font-medium text-[var(--text-ink)]">
                            {org.owner?.phone ? (
                              <a href={`tel:${org.owner.phone}`} className="hover:underline">
                                {org.owner.phone}
                              </a>
                            ) : (
                              <span className="font-sans text-[var(--text-ash)]">Not provided</span>
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-medium tracking-wide text-[var(--text-ash)] uppercase">
                            Activity
                          </p>
                          <p className="mt-0.5 font-medium text-[var(--text-ink)]">
                            {org.eventsCount ?? 0} events ({org.publishedEventsCount ?? 0} live) ·{" "}
                            {org.membersCount ?? 0} staff
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-[10px] font-medium tracking-wide text-[var(--text-ash)] uppercase">
                            Organisation ID
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-ash)]">
                            {org.id}
                          </p>
                        </div>
                      </div>

                      {/* Review note input (saved on Accept / Reject) */}
                      <div className="space-y-1">
                        <label
                          htmlFor={`org-note-${org.id}`}
                          className="text-[11px] font-medium text-[var(--text-ash)]"
                        >
                          Verification / rejection note
                        </label>
                        <input
                          id={`org-note-${org.id}`}
                          value={noteDraft}
                          onChange={(e) =>
                            setOrgNotesDraft((prev) => ({
                              ...prev,
                              [org.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional reason saved with your Accept or Reject decision..."
                          className={inputClassName}
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          disabled={org.status === "verified"}
                          onClick={() => void handleOrgStatus(org.id, "verified", noteDraft)}
                        >
                          Accept / Verify
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={org.status === "suspended"}
                          onClick={() => void handleOrgStatus(org.id, "suspended", noteDraft)}
                        >
                          Reject / Suspend
                        </Button>
                        {org.status !== "pending" ? (
                          <button
                            type="button"
                            onClick={() => void handleOrgStatus(org.id, "pending", noteDraft)}
                            className="rounded-full px-3 py-2 text-xs font-medium text-[var(--text-ash)] hover:text-[var(--text-ink)]"
                          >
                            Reset pending
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {/* ============= TAB 2: ALL EVENTS (UPDATE / DELETE) ============= */}
        {tab === "events" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-3.5">
              <h2 className="font-display text-base font-semibold">
                All Events ({filteredEvents.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "published", "draft", "closed", "cancelled"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setEventStatusFilter(status)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition ${
                      eventStatusFilter === status
                        ? "border-[var(--accent-mint)]/50 bg-[var(--accent-volt)] text-[#14532d]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)]"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {editingEvent ? (
              <div className="space-y-4 rounded-[24px] border border-[var(--surface-obsidian)] bg-[var(--surface-paper)] p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold">
                    Edit Event · {editingEvent.orgName}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingEvent(null)}
                    className="text-xs font-medium text-[var(--text-ash)] hover:text-[var(--text-ink)]"
                  >
                    Cancel ✕
                  </button>
                </div>

                <form onSubmit={handleSaveEventEdit} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Event title">
                      <input
                        required
                        value={editingEvent.title}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, title: e.target.value })
                        }
                        className={inputClassName}
                      />
                    </Field>
                    <Field label="City">
                      <CitySelect
                        value={editingEvent.city}
                        onChange={(city) => setEditingEvent({ ...editingEvent, city })}
                        placeholder="Select city"
                      />
                    </Field>
                    <Field label="Category">
                      <select
                        value={editingEvent.category}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, category: e.target.value })
                        }
                        className={inputClassName}
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Status">
                      <select
                        value={editingEvent.status}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, status: e.target.value })
                        }
                        className={inputClassName}
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                        <option value="closed">Closed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </Field>
                    <Field label="Pay type">
                      <select
                        value={editingEvent.payType}
                        onChange={(e) =>
                          setEditingEvent({ ...editingEvent, payType: e.target.value })
                        }
                        className={inputClassName}
                      >
                        <option value="paid">Paid</option>
                        <option value="unpaid">Unpaid</option>
                        <option value="ngo">NGO</option>
                        <option value="for_cause">For Cause</option>
                      </select>
                    </Field>
                  </div>

                  <Field label="Description">
                    <textarea
                      rows={3}
                      value={editingEvent.description}
                      onChange={(e) =>
                        setEditingEvent({ ...editingEvent, description: e.target.value })
                      }
                      className={inputClassName}
                    />
                  </Field>

                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" type="button" onClick={() => setEditingEvent(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={savingEvent}>
                      {savingEvent ? "Saving..." : "Save changes"}
                    </Button>
                  </div>
                </form>
              </div>
            ) : null}

            {filteredEvents.length === 0 ? (
              <EmptyState
                title="No events found"
                description="Post a Crewor Official event or wait for verified organisers."
              />
            ) : (
              <div className="space-y-2.5">
                {filteredEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="flex flex-col gap-3 rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-display text-base font-semibold">
                          {evt.title}
                        </h3>
                        <Badge tone={STATUS_TONE[evt.status] ?? "neutral"}>{evt.status}</Badge>
                        {evt.orgName === "Crewor Official" ? (
                          <Badge tone="mint">Crewor Official</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-[var(--text-ash)]">
                        {evt.orgName} · {evt.city} · {evt.category} · {evt.headcount} spots ·{" "}
                        {evt.payType === "paid" && evt.payAmountInr
                          ? `₹${evt.payAmountInr.toLocaleString("en-IN")}`
                          : evt.payType}{" "}
                        · {formatDate(evt.createdAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Link
                        href={`/events/${evt.id}`}
                        className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-1.5 text-xs font-medium hover:border-[var(--surface-obsidian)]"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => setEditingEvent(evt)}
                        className="rounded-full bg-[var(--surface-obsidian)] px-3.5 py-1.5 text-xs font-medium text-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteEvent(evt)}
                        className="rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* ============= TAB 3: POST CREWOR OFFICIAL EVENT ============= */}
        {tab === "official" ? (
          <div className="space-y-4 rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-5 sm:p-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-semibold">Post Crewor Official Event</h2>
                <Badge tone="mint">Official</Badge>
              </div>
              <p className="text-xs text-[var(--text-ash)]">
                Created under the verified <strong>Crewor Official</strong> organisation and listed live on <code>/events</code>.
              </p>
            </div>

            <form onSubmit={handleCreateOfficialEvent} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Field label="Event title">
                  <input
                    required
                    value={offTitle}
                    onChange={(e) => setOffTitle(e.target.value)}
                    placeholder="e.g. Crewor Campus Ambassadors Summit"
                    className={inputClassName}
                  />
                </Field>
                <Field label="City">
                  <CitySelect
                    required
                    value={offCity}
                    onChange={setOffCity}
                    placeholder="Select city"
                  />
                </Field>
                <Field label="Category">
                  <select
                    value={offCategory}
                    onChange={(e) => setOffCategory(e.target.value)}
                    className={inputClassName}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Pay type">
                  <select
                    value={offPayType}
                    onChange={(e) =>
                      setOffPayType(e.target.value as "paid" | "unpaid" | "ngo" | "for_cause")
                    }
                    className={inputClassName}
                  >
                    <option value="paid">Paid</option>
                    <option value="unpaid">Unpaid Volunteer</option>
                    <option value="ngo">NGO</option>
                    <option value="for_cause">For Cause</option>
                  </select>
                </Field>
                <Field label="Primary role title">
                  <input
                    required
                    value={offRoleTitle}
                    onChange={(e) => setOffRoleTitle(e.target.value)}
                    placeholder="e.g. Registration Desk"
                    className={inputClassName}
                  />
                </Field>
                <Field label="Crew spots (headcount)">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={offHeadcount}
                    onChange={(e) => setOffHeadcount(e.target.value)}
                    className={inputClassName}
                  />
                </Field>
                {offPayType === "paid" ? (
                  <Field label="Pay per person (₹ INR)">
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={offPayAmount}
                      onChange={(e) => setOffPayAmount(e.target.value)}
                      className={inputClassName}
                    />
                  </Field>
                ) : null}
                <Field label="Dress code (optional)">
                  <input
                    value={offDressCode}
                    onChange={(e) => setOffDressCode(e.target.value)}
                    placeholder="e.g. Black polo & sneakers"
                    className={inputClassName}
                  />
                </Field>
                <Field label="Publish status">
                  <select
                    value={offStatus}
                    onChange={(e) => setOffStatus(e.target.value as "published" | "draft")}
                    className={inputClassName}
                  >
                    <option value="published">Publish immediately</option>
                    <option value="draft">Save as draft</option>
                  </select>
                </Field>
              </div>

              <Field label="Event description">
                <textarea
                  rows={4}
                  value={offDescription}
                  onChange={(e) => setOffDescription(e.target.value)}
                  placeholder="Share shift briefing, reporting details, and perks (never include Aadhaar)."
                  className={inputClassName}
                />
              </Field>

              <div className="flex justify-end">
                <Button type="submit" disabled={creatingOfficial}>
                  {creatingOfficial ? "Publishing..." : "Create Crewor Official Event"}
                </Button>
              </div>
            </form>
          </div>
        ) : null}

        {/* ============= TAB 4: BLOGS ============= */}
        {tab === "blogs" ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.05fr_1fr] lg:items-start">
            <div className="space-y-4 rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold">
                    {editingBlogId ? "Edit blog post" : "Upload new blog post"}
                  </h2>
                  <p className="text-xs text-[var(--text-ash)]">
                    Live on <code>/welcome</code> &amp; <code>/blog</code>. Covers use Cloudinary WebP.
                  </p>
                </div>
                {editingBlogId ? (
                  <button
                    type="button"
                    onClick={resetBlogForm}
                    className="text-xs font-medium text-[var(--text-ash)] hover:text-[var(--text-ink)]"
                  >
                    + New post
                  </button>
                ) : null}
              </div>

              {!blogsAvailable ? (
                <ErrorState message="Run supabase/migrations/202701010001_admin_console_and_blogs.sql and 202701010002_blog_seo_fields.sql in Supabase SQL Editor to enable live blogs." />
              ) : null}

              <form onSubmit={handleSaveBlog} className="space-y-3.5">
                <Field label="Article title">
                  <input
                    required
                    value={blogTitle}
                    onChange={(e) => setBlogTitle(e.target.value)}
                    placeholder="e.g. How to prepare for your first event shift"
                    className={inputClassName}
                  />
                </Field>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {!editingBlogId ? (
                    <Field label="URL slug (optional)" hint="Auto-generated from title">
                      <input
                        value={blogSlug}
                        onChange={(e) => setBlogSlug(e.target.value)}
                        placeholder="first-event-shift-guide"
                        className={inputClassName}
                      />
                    </Field>
                  ) : null}
                  <Field label="Tag (powers related posts)">
                    <input
                      required
                      value={blogTag}
                      onChange={(e) => setBlogTag(e.target.value)}
                      placeholder="Operations / Safety / Guide"
                      className={inputClassName}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field label="Author (E-E-A-T)">
                    <input
                      value={blogAuthorName}
                      onChange={(e) => setBlogAuthorName(e.target.value)}
                      placeholder="Crewor Editorial Team"
                      className={inputClassName}
                    />
                  </Field>
                  <Field label="Audience CTA">
                    <select
                      value={blogAudience}
                      onChange={(e) =>
                        setBlogAudience(e.target.value as "both" | "workers" | "agencies")
                      }
                      className={inputClassName}
                    >
                      <option value="both">Both (Signup)</option>
                      <option value="workers">Workers (→ /events)</option>
                      <option value="agencies">Agencies (→ /agency)</option>
                    </select>
                  </Field>
                  <Field label="City tag (optional)">
                    <input
                      value={blogCityTag}
                      onChange={(e) => setBlogCityTag(e.target.value)}
                      placeholder="e.g. Chennai"
                      className={inputClassName}
                    />
                  </Field>
                </div>

                <Field label="Short excerpt (shown on /welcome card)">
                  <textarea
                    required
                    rows={2}
                    maxLength={300}
                    value={blogExcerpt}
                    onChange={(e) => setBlogExcerpt(e.target.value)}
                    placeholder="1–2 crisp sentences."
                    className={inputClassName}
                  />
                </Field>

                {/* Markdown Editor with Write / Preview & Formatting Toolbar */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium">Article body (Markdown)</span>
                      <span className="rounded-full bg-[var(--surface-canvas)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-ash)]">
                        {calculateReadingTimeMinutes(
                          blogBodyText.split(/\n{2,}|\n/).filter(Boolean),
                          blogExcerpt
                        )}{" "}
                        min read
                      </span>
                    </div>
                    <div className="inline-flex rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setBlogEditorMode("write")}
                        className={`rounded-full px-2.5 py-0.5 font-medium ${
                          blogEditorMode === "write"
                            ? "bg-white text-[var(--text-ink)] shadow-sm"
                            : "text-[var(--text-ash)]"
                        }`}
                      >
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setBlogEditorMode("preview")}
                        className={`rounded-full px-2.5 py-0.5 font-medium ${
                          blogEditorMode === "preview"
                            ? "bg-white text-[var(--text-ink)] shadow-sm"
                            : "text-[var(--text-ash)]"
                        }`}
                      >
                        Preview
                      </button>
                    </div>
                  </div>

                  {blogEditorMode === "write" ? (
                    <>
                      <div className="flex flex-wrap gap-1">
                        {[
                          { label: "H2", snippet: "\n## Heading\n" },
                          { label: "H3", snippet: "\n### Subheading\n" },
                          { label: "Bold", snippet: "**bold text**" },
                          { label: "List", snippet: "\n- Point one\n- Point two\n" },
                          { label: "Link", snippet: "[Browse events](/events)" },
                          { label: "Quote", snippet: "\n> Key takeaway\n" },
                        ].map((tool) => (
                          <button
                            key={tool.label}
                            type="button"
                            onClick={() => insertMarkdownSnippet(tool.snippet)}
                            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-2 py-1 text-[10px] font-medium text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]/40"
                          >
                            {tool.label}
                          </button>
                        ))}
                      </div>
                      <textarea
                        ref={bodyTextareaRef}
                        required
                        rows={7}
                        value={blogBodyText}
                        onChange={(e) => setBlogBodyText(e.target.value)}
                        placeholder={"## Introduction\n\nWrite clearly using H2/H3, **bold**, - lists, and [internal links](/events)."}
                        className={`${inputClassName} font-mono text-xs`}
                      />
                    </>
                  ) : (
                    <div className="min-h-[168px] rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-4">
                      {blogBodyText.trim() ? (
                        <BlogMarkdown blocks={blogBodyText.split(/\n{2,}/)} />
                      ) : (
                        <p className="text-xs text-[var(--text-ash)]">Nothing to preview yet.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Cover Image + Alt Text */}
                <div className="space-y-2 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3.5">
                  <p className="text-xs font-medium">Cover image (Cloudinary WebP · optional)</p>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleBlogCoverUpload}
                    className="sr-only"
                  />
                  {blogCoverUrl ? (
                    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[12px] border border-[var(--border-hairline)]">
                      <Image
                        src={blogCoverUrl}
                        alt={blogCoverAlt || "Blog cover preview"}
                        fill
                        sizes="(max-width: 768px) 100vw, 480px"
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                    >
                      {uploadingCover
                        ? "Uploading WebP..."
                        : blogCoverUrl
                        ? "Change cover"
                        : "Upload cover image"}
                    </Button>
                    {blogCoverUrl ? (
                      <button
                        type="button"
                        onClick={() => {
                          setBlogCoverUrl(null);
                          setBlogCoverPublicId(null);
                          setBlogCoverAlt("");
                        }}
                        className="rounded-full px-3 py-2 text-xs font-medium text-[var(--text-ash)] hover:text-red-600"
                      >
                        Remove cover
                      </button>
                    ) : null}
                  </div>
                  <Field label="Cover image alt text" hint="For Google Images & accessibility">
                    <input
                      maxLength={160}
                      value={blogCoverAlt}
                      onChange={(e) => setBlogCoverAlt(e.target.value)}
                      placeholder="e.g. Event crew checking in guests at a tech summit registration desk"
                      className={`${inputClassName} bg-white`}
                    />
                  </Field>
                </div>

                {/* SEO & Search Snippet Box */}
                <div className="space-y-3 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3.5">
                  <p className="text-xs font-semibold text-[var(--text-ink)]">
                    Search Snippet &amp; SEO
                  </p>

                  <Field label="Focus keyword (internal guide)">
                    <input
                      maxLength={80}
                      value={blogFocusKeyword}
                      onChange={(e) => setBlogFocusKeyword(e.target.value)}
                      placeholder="e.g. event staffing India"
                      className={`${inputClassName} bg-white`}
                    />
                  </Field>

                  {blogFocusKeyword.trim() ? (() => {
                    const kw = blogFocusKeyword.trim().toLowerCase();
                    const inTitle = (blogSeoTitle || blogTitle).toLowerCase().includes(kw);
                    const inExcerpt = (blogMetaDescription || blogExcerpt).toLowerCase().includes(kw);
                    const inBody = blogBodyText.toLowerCase().includes(kw);
                    return (
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-medium">
                        {[
                          { label: "In title", ok: inTitle },
                          { label: "In snippet", ok: inExcerpt },
                          { label: "In body", ok: inBody },
                        ].map((item) => (
                          <span
                            key={item.label}
                            className={`rounded-full px-2 py-0.5 ${
                              item.ok
                                ? "bg-[var(--accent-mint-soft)] text-[#14532d]"
                                : "bg-[var(--accent-pink-soft)] text-[#831843]"
                            }`}
                          >
                            {item.ok ? "✓" : "○"} {item.label}
                          </span>
                        ))}
                      </div>
                    );
                  })() : null}

                  <Field
                    label="SEO title override"
                    hint={`${blogSeoTitle.length}/60 · Defaults to article title`}
                  >
                    <input
                      maxLength={70}
                      value={blogSeoTitle}
                      onChange={(e) => setBlogSeoTitle(e.target.value)}
                      placeholder={blogTitle || "Max 60 characters"}
                      className={`${inputClassName} bg-white`}
                    />
                  </Field>

                  <Field
                    label="Meta description"
                    hint={`${blogMetaDescription.length}/160 · Defaults to excerpt`}
                  >
                    <textarea
                      rows={2}
                      maxLength={180}
                      value={blogMetaDescription}
                      onChange={(e) => setBlogMetaDescription(e.target.value)}
                      placeholder={blogExcerpt || "Search snippet (max 160 characters)"}
                      className={`${inputClassName} bg-white`}
                    />
                  </Field>

                  {/* Live Google Snippet Preview */}
                  <div className="rounded-[12px] border border-[var(--border-hairline)] bg-white p-3 text-left">
                    <p className="text-[10px] font-medium text-[var(--text-ash)] uppercase">
                      Google preview
                    </p>
                    <p className="mt-1 truncate text-[11px] text-[#15803d]">
                      crewor.in › blog › {slugifyBlogTitle(blogSlug || blogTitle) || "your-post-slug"}
                    </p>
                    <p className="truncate text-sm font-medium text-[#1a0dab]">
                      {(blogSeoTitle || blogTitle || "Your article title").slice(0, 60)}
                    </p>
                    <p className="line-clamp-2 text-xs text-[#4d5156]">
                      {(blogMetaDescription || blogExcerpt || "Your article summary will appear here in Google search results.").slice(0, 160)}
                    </p>
                  </div>

                  {/* Advanced SEO (collapsed) */}
                  <details className="text-xs">
                    <summary className="cursor-pointer font-medium text-[var(--text-ash)] hover:text-[var(--text-ink)]">
                      Advanced SEO (canonical URL &amp; noindex)
                    </summary>
                    <div className="mt-2.5 space-y-2.5 pt-1">
                      <Field label="Canonical URL override" hint="Auto-set to /blog/slug if blank">
                        <input
                          value={blogCanonicalUrl}
                          onChange={(e) => setBlogCanonicalUrl(e.target.value)}
                          placeholder="https://crewor.in/blog/..."
                          className={`${inputClassName} bg-white`}
                        />
                      </Field>
                      <label className="flex items-center gap-2 rounded-[10px] bg-white p-2.5 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={blogNoindex}
                          onChange={(e) => setBlogNoindex(e.target.checked)}
                          className="h-4 w-4 accent-[var(--surface-obsidian)]"
                        />
                        Noindex (hide from Google search engines)
                      </label>
                    </div>
                  </details>
                </div>

                <label className="flex items-center gap-2 rounded-[12px] bg-[var(--surface-canvas)] p-3 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={blogPublished}
                    onChange={(e) => setBlogPublished(e.target.checked)}
                    className="h-4 w-4 accent-[var(--surface-obsidian)]"
                  />
                  Publish live on /welcome and /blog
                </label>

                <div className="flex justify-end gap-2">
                  {editingBlogId ? (
                    <Button type="button" variant="secondary" onClick={resetBlogForm}>
                      Cancel
                    </Button>
                  ) : null}
                  <Button type="submit" disabled={savingBlog || !blogsAvailable}>
                    {savingBlog
                      ? "Saving..."
                      : editingBlogId
                      ? "Update blog post"
                      : "Publish blog post"}
                  </Button>
                </div>
              </form>
            </div>

            <div className="space-y-3">
              <p className="px-1 text-xs font-medium text-[var(--text-ash)]">
                Published &amp; draft blog posts ({blogs.length})
              </p>
              {blogs.length === 0 ? (
                <EmptyState
                  title="No blog posts yet"
                  description="Upload your first blog post on the left."
                />
              ) : (
                blogs.map((post) => (
                  <div
                    key={post.id}
                    className="space-y-3 rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-4"
                  >
                    <div className="flex items-start gap-3">
                      {post.coverImageUrl ? (
                        <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-[10px] bg-[var(--surface-bone)]">
                          <Image
                            src={post.coverImageUrl}
                            alt={post.title}
                            fill
                            sizes="96px"
                            className="object-cover"
                          />
                        </div>
                      ) : null}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Badge tone={post.published ? "mint" : "neutral"}>
                            {post.published ? "Live" : "Draft"}
                          </Badge>
                          <span className="text-[11px] text-[var(--text-ash)]">
                            {post.tag} · {formatDate(post.publishedAt)}
                          </span>
                        </div>
                        <h4 className="truncate font-display text-sm font-semibold">
                          {post.title}
                        </h4>
                        <p className="line-clamp-2 text-xs text-[var(--text-ash)]">
                          {post.excerpt}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 py-1 text-xs font-medium hover:border-[var(--surface-obsidian)]"
                      >
                        Open
                      </Link>
                      <button
                        type="button"
                        onClick={() => startEditBlog(post)}
                        className="rounded-full bg-[var(--surface-obsidian)] px-3 py-1 text-xs font-medium text-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteBlog(post)}
                        className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}

        {/* ============= TAB 5: USERS ============= */}
        {tab === "users" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-3.5">
              <h2 className="font-display text-base font-semibold">
                Users &amp; Organisers ({filteredUsers.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "worker", "organiser", "admin"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setUserTypeFilter(type)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition ${
                      userTypeFilter === type
                        ? "border-[var(--accent-mint)]/50 bg-[var(--accent-volt)] text-[#14532d]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)]"
                    }`}
                  >
                    {type === "worker" ? "Crew" : type}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)]">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="border-b border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[11px] font-medium text-[var(--text-ash)]">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">City</th>
                    <th className="px-4 py-3">Organisation</th>
                    <th className="px-4 py-3">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-[var(--text-ash)]">
                        No users match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 font-medium">{u.displayName}</td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={
                              u.accountType === "admin"
                                ? "mint"
                                : u.accountType === "organiser"
                                ? "lime"
                                : "neutral"
                            }
                          >
                            {u.accountType === "worker" ? "Crew" : u.accountType}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-[var(--text-ash)]">{u.city}</td>
                        <td className="px-4 py-3 text-[var(--text-ash)]">
                          {u.orgName ? `${u.orgName}${u.orgRole ? ` (${u.orgRole})` : ""}` : "—"}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-ash)]">
                          {formatDate(u.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* ============= TAB 6: AUDIT LOG ============= */}
        {tab === "audit" ? (
          <div className="space-y-3 rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Admin Audit Log</h2>
              <span className="text-[11px] text-[var(--text-ash)]">Latest 25 actions</span>
            </div>
            {auditLogs.length === 0 ? (
              <p className="rounded-[16px] bg-[var(--surface-canvas)] p-6 text-center text-xs text-[var(--text-ash)]">
                No audit log entries recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)] text-xs">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <span className="rounded-full bg-[var(--surface-canvas)] px-2.5 py-1 font-mono text-[11px]">
                      {log.action}
                    </span>
                    <span className="text-[11px] text-[var(--text-ash)]">
                      {log.entityType} · {formatDate(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </main>
    </div>
  );
}
