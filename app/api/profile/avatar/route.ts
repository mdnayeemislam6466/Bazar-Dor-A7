import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { Files } from 'files-sdk';
import { neon } from 'files-sdk/neon';

export const runtime = 'nodejs';

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const BUCKET = 'bazardor-user-avatars';

const files = new Files({
  adapter: neon({
    bucket: BUCKET,
  }),
});

function detectImageType(buffer: Buffer) {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { extension: 'jpg', mime: 'image/jpeg' };
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )
  ) {
    return { extension: 'png', mime: 'image/png' };
  }

  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { extension: 'webp', mime: 'image/webp' };
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: 'Please sign in first.' },
        { status: 401 }
      );
    }

    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) {
      return NextResponse.json(
        { error: 'Invalid request origin.' },
        { status: 403 }
      );
    }

    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > MAX_FILE_SIZE + 64 * 1024) {
      return NextResponse.json(
        { error: 'Image must be smaller than 2 MB.' },
        { status: 413 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'No image file provided.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'Image must be smaller than 2 MB.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const imageType = detectImageType(buffer);

    if (!imageType) {
      return NextResponse.json(
        { error: 'Only JPEG, PNG and WebP images are allowed.' },
        { status: 400 }
      );
    }

    const endpoint = process.env.AWS_ENDPOINT_URL_S3;

    if (!endpoint) {
      throw new Error('Storage endpoint is not configured.');
    }

    const key = `avatars/${session.user.id}/${randomUUID()}.${imageType.extension}`;

    await files.upload(key, buffer, {
      contentType: imageType.mime,
      cacheControl: 'public, max-age=31536000, immutable',
    });

    const imageUrl =
      `${endpoint.replace(/\/+$/, '')}/${BUCKET}/` +
      key.split('/').map(encodeURIComponent).join('/');

    return NextResponse.json({ imageUrl });
  } catch {
    return NextResponse.json(
      { error: 'Unable to upload profile image.' },
      { status: 500 }
    );
  }
}
