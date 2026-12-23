import React from 'react';
import { Link } from 'react-router-dom';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-[#8B5CF6] text-sm font-extrabold text-white shadow-card">
        PD
      </span>
      PrepDojo
    </Link>
  );
}
