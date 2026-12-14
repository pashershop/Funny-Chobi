import { NextResponse } from 'next/server';
import { getSiteSettings } from '@/lib/site';

export async function GET() {
  const settings = getSiteSettings();
  return NextResponse.json({ settings });
}
