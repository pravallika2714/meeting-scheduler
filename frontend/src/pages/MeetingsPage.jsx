import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMeetings } from '../services/meetingService';
import MeetingCard from '../components/MeetingCard';
import {
  HiPlus, HiSearch, HiX, HiSortAscending, HiCalendar, HiAdjustments
} from 'react-icons/hi';
import './MeetingsPage.css';

const STATUS_OPTIONS = ['all', 'scheduled', 'ongoing', 'completed', 'cancelled'];

const SORT_OPTIONS = [
  { value: 'date-asc',      label: 'Date: Soonest first' },
  { value: 'date-desc',     label: 'Date: Latest first' },
  { value: 'title-asc',     label: 'Title: A → Z' },
  { value: 'title-desc',    label: 'Title: Z → A' },
  { value: 'duration-asc',  label: 'Duration: Shortest' },
  { value: 'duration-desc', label: 'Duration: Longest' },
];

const MeetingsPage = () => {
  const navigate = useNavigate();
  const [meetings, setMeetings]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy]           = useState('date-asc');
  const [dateFrom, setDateFrom]       = useState('');
  const [dateTo, setDateTo]           = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    const fetchMeetings = async () => {
      try {
        const res = await getMeetings();
        setMeetings(res.data.meetings || []);
      } catch {
        setMeetings([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMeetings();
  }, []);

  const handleDelete = (id) => setMeetings((prev) => prev.filter((m) => m._id !== id));

  // ── Active filter chips ─────────────────────────────────────────────────────
  const activeChips = useMemo(() => {
    const chips = [];
    if (search)             chips.push({ key: 'search',   label: `"${search}"`,       onRemove: () => setSearch('') });
    if (statusFilter !== 'all') chips.push({ key: 'status', label: statusFilter,        onRemove: () => setStatusFilter('all') });
    if (dateFrom)           chips.push({ key: 'from',     label: `From ${dateFrom}`,   onRemove: () => setDateFrom('') });
    if (dateTo)             chips.push({ key: 'to',       label: `To ${dateTo}`,       onRemove: () => setDateTo('') });
    if (sortBy !== 'date-asc') {
      const opt = SORT_OPTIONS.find(o => o.value === sortBy);
      chips.push({ key: 'sort', label: opt?.label, onRemove: () => setSortBy('date-asc') });
    }
    return chips;
  }, [search, statusFilter, sortBy, dateFrom, dateTo]);

  const clearAll = () => {
    setSearch(''); setStatusFilter('all'); setSortBy('date-asc');
    setDateFrom(''); setDateTo('');
  };

  // ── Filter + sort ───────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = meetings.filter((m) => {
      const q = search.toLowerCase();
      const matchSearch =
        m.title?.toLowerCase().includes(q) ||
        m.description?.toLowerCase().includes(q) ||
        m.location?.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || m.status === statusFilter;
      const matchFrom   = !dateFrom || (m.date && m.date >= dateFrom);
      const matchTo     = !dateTo   || (m.date && m.date <= dateTo);
      return matchSearch && matchStatus && matchFrom && matchTo;
    });

    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':      return (a.date || '') < (b.date || '') ? -1 : 1;
        case 'date-desc':     return (a.date || '') > (b.date || '') ? -1 : 1;
        case 'title-asc':     return a.title?.localeCompare(b.title);
        case 'title-desc':    return b.title?.localeCompare(a.title);
        case 'duration-asc':  return (a.duration || 0) - (b.duration || 0);
        case 'duration-desc': return (b.duration || 0) - (a.duration || 0);
        default: return 0;
      }
    });
    return list;
  }, [meetings, search, statusFilter, sortBy, dateFrom, dateTo]);

  const hasFilters = activeChips.length > 0;

  return (
    <div className="page-wrapper">
      <div className="container">

        {/* ── Page Header ── */}
        <div className="page-header">
          <div className="meetings-header-row">
            <div>
              <h1 className="meetings-title">
                All Meetings
                {!loading && (
                  <span className="meetings-count-badge">{meetings.length}</span>
                )}
              </h1>
              <p>Manage and track all your scheduled sessions</p>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => navigate('/meetings/create')}
              id="new-meeting-btn"
            >
              <HiPlus /> New Meeting
            </button>
          </div>
        </div>

        {/* ── Main Toolbar ── */}
        <div className="meetings-toolbar-card">

          {/* Row 1: Search + Advanced toggle + Sort */}
          <div className="toolbar-row-1">
            {/* Search */}
            <div className="search-wrap">
              <HiSearch className="search-icon" />
              <input
                id="meeting-search"
                type="text"
                className="search-input"
                placeholder="Search by title, description, or location…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoComplete="off"
              />
              {search && (
                <button
                  className="search-clear-btn"
                  onClick={() => setSearch('')}
                  title="Clear search"
                  id="clear-search-btn"
                >
                  <HiX />
                </button>
              )}
            </div>

            {/* Sort */}
            <div className="sort-wrap">
              <HiSortAscending className="sort-icon" />
              <select
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                id="sort-select"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {/* Advanced toggle */}
            <button
              className={`advanced-toggle-btn ${showAdvanced ? 'active' : ''}`}
              onClick={() => setShowAdvanced((v) => !v)}
              id="advanced-filter-btn"
              title="Date range filter"
            >
              <HiAdjustments />
              <span>Filters</span>
              {(dateFrom || dateTo) && <span className="adv-dot" />}
            </button>
          </div>

          {/* Row 2: Status tabs */}
          <div className="filter-tabs">
            {STATUS_OPTIONS.map((s) => (
              <button
                key={s}
                className={`filter-tab ${statusFilter === s ? 'active' : ''} filter-tab-${s}`}
                onClick={() => setStatusFilter(s)}
                id={`filter-${s}`}
              >
                <span className="tab-dot" />
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>

          {/* Row 3 (advanced): Date range */}
          {showAdvanced && (
            <div className="advanced-panel fade-in">
              <div className="date-range-group">
                <div className="date-field">
                  <label htmlFor="date-from" className="date-label">
                    <HiCalendar /> From
                  </label>
                  <input
                    id="date-from"
                    type="date"
                    className="date-input"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    max={dateTo || undefined}
                  />
                </div>
                <div className="date-range-sep">→</div>
                <div className="date-field">
                  <label htmlFor="date-to" className="date-label">
                    <HiCalendar /> To
                  </label>
                  <input
                    id="date-to"
                    type="date"
                    className="date-input"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    min={dateFrom || undefined}
                  />
                </div>
                {(dateFrom || dateTo) && (
                  <button
                    className="date-clear-btn"
                    onClick={() => { setDateFrom(''); setDateTo(''); }}
                    id="clear-date-range-btn"
                  >
                    Clear dates
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Active Filter Chips ── */}
        {hasFilters && (
          <div className="chips-row fade-in">
            {activeChips.map((chip) => (
              <span key={chip.key} className="filter-chip">
                {chip.label}
                <button
                  className="chip-remove"
                  onClick={chip.onRemove}
                  title={`Remove ${chip.key} filter`}
                >
                  <HiX />
                </button>
              </span>
            ))}
            <button className="btn-clear-all" onClick={clearAll} id="clear-all-filters-btn">
              Clear all
            </button>
          </div>
        )}

        {/* ── Results count ── */}
        {!loading && (
          <p className="results-count">
            {filtered.length === 0
              ? 'No results'
              : (<>Showing <strong>{filtered.length}</strong> of {meetings.length} meetings</>)
            }
          </p>
        )}

        {/* ── Grid ── */}
        {loading ? (
          <div className="spinner-overlay"><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state card card-body">
            <div className="empty-state-icon">🔍</div>
            <h3>{hasFilters ? 'No matches found' : 'No meetings yet'}</h3>
            <p>
              {hasFilters
                ? 'Try adjusting your search or filters'
                : 'Create your first meeting to get started'}
            </p>
            {hasFilters ? (
              <button className="btn btn-outline mt-2" onClick={clearAll} id="clear-filters-empty-btn">
                Clear filters
              </button>
            ) : (
              <button
                className="btn btn-primary mt-2"
                onClick={() => navigate('/meetings/create')}
                id="create-meeting-empty-btn"
              >
                <HiPlus /> Create Meeting
              </button>
            )}
          </div>
        ) : (
          <div className="meetings-list-grid">
            {filtered.map((meeting, i) => (
              <div
                key={meeting._id}
                className="meeting-card-wrapper fade-in"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <MeetingCard meeting={meeting} onDelete={handleDelete} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MeetingsPage;
