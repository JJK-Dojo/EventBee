import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');

  if (!url) {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  try {
    const response = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.statusText}`);
    }
    const html = await response.text();
    const $ = cheerio.load(html);

    const getMetaTag = (name: string) => {
      return $(`meta[property="og:${name}"]`).attr('content') || $(`meta[name="${name}"]`).attr('content') || '';
    };
    
    const preview = {
      url,
      title: getMetaTag('title') || $('title').first().text(),
      description: getMetaTag('description'),
      image: getMetaTag('image'),
      siteName: getMetaTag('site_name'),
    };

    if (!preview.title && !preview.description) {
        return NextResponse.json({ error: 'Could not generate a preview for this link.' }, { status: 404 });
    }

    return NextResponse.json(preview);
  } catch (error: any) {
    return NextResponse.json({ error: `Failed to generate preview: ${error.message}` }, { status: 500 });
  }
}
