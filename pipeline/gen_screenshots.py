"""
Generate App Store screenshots for Warble Awake.

Produces 5 designed screenshots at iPhone 6.9" resolution (1320 × 2868).
Uses real bird photos from the assets folder with simulated app UI.

Output: store/screenshots/final/01-*.png through 05-*.png

Usage:
    python3 pipeline/gen_screenshots.py
"""

import os
import math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# iPhone 16 Pro Max (6.9") — the required App Store size
W, H = 1320, 2868

ASSETS = os.path.join(os.path.dirname(__file__), '..', 'app', 'assets', 'birds')
OUT = os.path.join(os.path.dirname(__file__), '..', 'store', 'screenshots', 'final')

os.makedirs(OUT, exist_ok=True)

# App colour palette (dark mode — most striking for screenshots)
BG       = (29, 27, 24)       # #1D1B18
TEXT     = (245, 237, 216)    # #F5EDD8 warm white
DIM      = (155, 145, 133)    # #9B9185
FAINT    = (100,  93,  84)    # slightly dimmer

# --- Fonts ---------------------------------------------------------------

def load_font(candidates, size):
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except (IOError, OSError):
            pass
    return ImageFont.load_default()

SERIF_PATHS = [
    '/System/Library/Fonts/NewYork.ttf',
    '/System/Library/Fonts/Supplemental/Georgia.ttf',
    '/System/Library/Fonts/Supplemental/Times New Roman.ttf',
]
ITALIC_PATHS = [
    '/System/Library/Fonts/NewYorkItalic.ttf',
    '/System/Library/Fonts/Supplemental/Georgia Italic.ttf',
    '/System/Library/Fonts/Supplemental/Times New Roman Italic.ttf',
]
SANS_PATHS = [
    '/System/Library/Fonts/HelveticaNeue.ttc',
    '/System/Library/Fonts/Helvetica.ttc',
]

font_name   = load_font(SERIF_PATHS, 92)
font_name_m = load_font(SERIF_PATHS, 72)
font_sci    = load_font(ITALIC_PATHS, 36)
font_body   = load_font(SANS_PATHS, 30)
font_label  = load_font(SANS_PATHS, 24)
font_small  = load_font(SANS_PATHS, 20)
font_tab    = load_font(SANS_PATHS, 22)

# --- Helpers -------------------------------------------------------------

def rgba_tuple(rgb, a):
    return (*rgb, a)

def gradient_rect(draw, x0, y0, x1, y1, color_top, alpha_top, color_bot, alpha_bot, steps=120):
    """Draw a vertical gradient rectangle."""
    h_step = (y1 - y0) / steps
    for i in range(steps):
        t = i / (steps - 1)
        alpha = int(alpha_top + (alpha_bot - alpha_top) * t)
        r = int(color_top[0] + (color_bot[0] - color_top[0]) * t)
        g = int(color_top[1] + (color_bot[1] - color_top[1]) * t)
        b = int(color_top[2] + (color_bot[2] - color_top[2]) * t)
        draw.rectangle(
            [x0, y0 + i * h_step, x1, y0 + (i + 1) * h_step],
            fill=(r, g, b, alpha)
        )

def load_bird_photo(filename):
    path = os.path.join(ASSETS, filename)
    return Image.open(path).convert('RGBA')

def crop_portrait(photo, target_w, target_h, focus_x=0.5):
    """Crop a landscape photo into a portrait frame, biased toward focus_x."""
    pw, ph = photo.size
    scale = max(target_w / pw, target_h / ph)
    new_w = int(pw * scale)
    new_h = int(ph * scale)
    photo = photo.resize((new_w, new_h), Image.LANCZOS)
    # Horizontal crop centred on focus point
    left = int((new_w - target_w) * focus_x)
    left = max(0, min(left, new_w - target_w))
    top = 0
    return photo.crop((left, top, left + target_w, top + target_h))

def draw_text_shadow(draw, xy, text, font, fill, shadow_alpha=140):
    x, y = xy
    for dx in range(-2, 3):
        for dy in range(-2, 3):
            if dx == 0 and dy == 0:
                continue
            draw.text((x + dx, y + dy), text, font=font, fill=(0, 0, 0, shadow_alpha))

def centered_text(draw, y, text, font, fill, shadow=True):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    x = (W - tw) // 2
    if shadow:
        draw_text_shadow(draw, (x, y), text, font, fill)
    draw.text((x, y), text, font=font, fill=fill)
    return bbox[3] - bbox[1]  # return line height

def wrap_text(text, font, max_width, draw):
    words = text.split()
    lines = []
    current = ''
    for word in words:
        test = (current + ' ' + word).strip()
        bbox = draw.textbbox((0, 0), test, font=font)
        if bbox[2] - bbox[0] <= max_width:
            current = test
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines

def draw_wrapped_centered(draw, y, text, font, fill, max_width, line_spacing=8, shadow=True):
    lines = wrap_text(text, font, max_width, draw)
    for line in lines:
        h = centered_text(draw, y, line, font, fill, shadow=shadow)
        y += h + line_spacing
    return y

def draw_play_button(draw, cx, cy, r, color, dim_color):
    """Draw a circular play button."""
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(*dim_color, 180), width=2)
    # Triangle
    tri_size = r * 0.38
    tx = cx + tri_size * 0.3
    pts = [
        (tx - tri_size * 0.5, cy - tri_size * 0.9),
        (tx - tri_size * 0.5, cy + tri_size * 0.9),
        (tx + tri_size * 1.1, cy),
    ]
    draw.polygon(pts, fill=(*color, 230))

def draw_tab_bar(canvas, active_tab=0):
    """Draw a minimal tab bar at the bottom."""
    overlay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    bar_h = 110
    bar_y = H - bar_h
    draw.rectangle([0, bar_y, W, H], fill=(*BG, 240))

    tabs = ['Today', 'Alarms', 'Birds', 'Settings']
    tab_w = W // len(tabs)
    for i, label in enumerate(tabs):
        cx = tab_w * i + tab_w // 2
        color = TEXT if i == active_tab else DIM
        # Dot above active tab
        if i == active_tab:
            draw.ellipse([cx - 3, bar_y + 10, cx + 3, bar_y + 16], fill=(*TEXT, 220))
        bbox = draw.textbbox((0, 0), label, font=font_tab)
        tw = bbox[2] - bbox[0]
        draw.text((cx - tw // 2, bar_y + 28), label, font=font_tab, fill=(*color, 220))

    canvas.alpha_composite(overlay)

def draw_status_bar(canvas):
    """Draw a minimal iOS-style status bar."""
    overlay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    # Gradient darkening at top
    for i in range(80):
        alpha = int(180 * (1 - i / 80))
        draw.rectangle([0, i, W, i + 1], fill=(0, 0, 0, alpha))
    # Time pill (Dynamic Island area)
    pill_w, pill_h = 220, 44
    px = (W - pill_w) // 2
    draw.rounded_rectangle([px, 10, px + pill_w, 10 + pill_h], radius=22, fill=(0, 0, 0, 200))
    canvas.alpha_composite(overlay)

# --- Screenshot builders -------------------------------------------------

def make_today_screen(photo_file, common_name, sci_name, label_text, fact, focus_x=0.5, out_name='01-today.png'):
    canvas = Image.new('RGBA', (W, H), (*BG, 255))

    # Photo fills top ~76% of screen
    photo_h = int(H * 0.76)
    photo = load_bird_photo(photo_file)
    photo = crop_portrait(photo, W, photo_h, focus_x)
    canvas.paste(photo, (0, 0), photo)

    # Gradient: transparent → BG over bottom 55% of photo
    overlay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    grad_start = int(photo_h * 0.42)
    gradient_rect(draw, 0, grad_start, W, photo_h + 10,
                  BG, 0, BG, 255, steps=160)
    # Also soften top (status bar)
    gradient_rect(draw, 0, 0, W, int(photo_h * 0.20),
                  BG, 140, BG, 0, steps=60)
    canvas.alpha_composite(overlay)

    draw = ImageDraw.Draw(canvas)

    # Text layout starts at ~63% down
    text_start = int(photo_h * 0.63)
    pad = 72  # horizontal padding

    # Label ("Today's bird" / "Who woke you up")
    bbox = draw.textbbox((0, 0), label_text.upper(), font=font_label)
    lw = bbox[2] - bbox[0]
    draw.text(((W - lw) // 2, text_start), label_text.upper(),
              font=font_label, fill=(*TEXT, 180))

    # Bird name
    y = text_start + 38
    max_name_w = W - pad * 2
    bbox = draw.textbbox((0, 0), common_name, font=font_name)
    if bbox[2] - bbox[0] > max_name_w:
        font_used = font_name_m
    else:
        font_used = font_name
    h = centered_text(draw, y, common_name, font_used, (*TEXT, 240))
    y += h + 10

    # Scientific name
    h = centered_text(draw, y, sci_name, font_sci, (*DIM, 220))
    y += h + 28

    # Fact
    max_fact_w = W - pad * 3
    y = draw_wrapped_centered(draw, y, fact, font_body, (*TEXT, 200), max_fact_w, line_spacing=10)
    y += 36

    # Play button row
    btn_r = 44
    btn_cx = pad + btn_r + 10
    btn_cy = y + btn_r
    draw_play_button(draw, btn_cx, btn_cy, btn_r, TEXT, DIM)
    # Song label
    draw.text((btn_cx + btn_r + 20, btn_cy - 20), 'Hear its song', font=font_body, fill=(*TEXT, 190))
    draw.text((btn_cx + btn_r + 20, btn_cy + 8), 'Real field recording', font=font_small, fill=(*DIM, 160))

    draw_status_bar(canvas)
    draw_tab_bar(canvas, active_tab=0)

    canvas.convert('RGB').save(os.path.join(OUT, out_name))
    print(f'  {out_name}')


def make_alarm_screen(out_name='02-alarms.png'):
    canvas = Image.new('RGBA', (W, H), (*BG, 255))

    # Faint bird silhouette background (wood thrush, very dim)
    try:
        bg_photo = load_bird_photo('wood-thrush.jpg')
        bg_photo = crop_portrait(bg_photo, W, H, 0.5)
        bg_photo = bg_photo.convert('RGBA')
        # Very dark overlay so it's barely visible — just texture
        dim_overlay = Image.new('RGBA', (W, H), (*BG, 210))
        bg_photo.alpha_composite(dim_overlay)
        canvas.alpha_composite(bg_photo)
    except Exception:
        pass

    draw = ImageDraw.Draw(canvas)

    pad = 72
    y = 160

    # Screen title
    centered_text(draw, y, 'Alarms', load_font(SERIF_PATHS, 68), (*TEXT, 240), shadow=False)
    y += 120

    # Alarm card
    card_x, card_w = pad, W - pad * 2
    card_y, card_h = y, 420
    draw.rounded_rectangle([card_x, card_y, card_x + card_w, card_y + card_h],
                           radius=32, fill=(255, 255, 255, 22), outline=(*DIM, 70), width=1)

    # Alarm header
    draw.text((card_x + 36, card_y + 28), 'Alarm 1  ·  Weekdays', font=font_label, fill=(*DIM, 200))

    # Time — large serif
    time_font = load_font(SERIF_PATHS, 140)
    time_text = '06:30'
    bbox = draw.textbbox((0, 0), time_text, font=time_font)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, card_y + 72), time_text, font=time_font, fill=(*TEXT, 240))

    # Day dots
    days = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
    active_days = {1, 2, 3, 4, 5}
    dot_size = 78
    dot_gap = 14
    dot_total_w = dot_size * 7 + dot_gap * 6
    dot_start_x = (W - dot_total_w) // 2
    dot_y = card_y + card_h - dot_size - 32
    for i, d in enumerate(days):
        dx = dot_start_x + i * (dot_size + dot_gap)
        if i in active_days:
            draw.ellipse([dx, dot_y, dx + dot_size, dot_y + dot_size], fill=(*TEXT, 230))
            bbox = draw.textbbox((0, 0), d, font=font_body)
            dw = bbox[2] - bbox[0]
            draw.text((dx + (dot_size - dw) // 2, dot_y + 20), d, font=font_body, fill=(*BG, 240))
        else:
            draw.ellipse([dx, dot_y, dx + dot_size, dot_y + dot_size],
                        outline=(*DIM, 100), width=1)
            bbox = draw.textbbox((0, 0), d, font=font_body)
            dw = bbox[2] - bbox[0]
            draw.text((dx + (dot_size - dw) // 2, dot_y + 20), d, font=font_body, fill=(*DIM, 160))

    y = card_y + card_h + 48

    # Add alarm button
    draw.rounded_rectangle([pad, y, W - pad, y + 100],
                           radius=28, outline=(*DIM, 110), width=1)
    bbox = draw.textbbox((0, 0), '+ Add an alarm', font=font_body)
    bw = bbox[2] - bbox[0]
    draw.text(((W - bw) // 2, y + 32), '+ Add an alarm', font=font_body, fill=(*TEXT, 210))
    y += 148

    # Snooze section
    draw.text((pad, y), 'SNOOZE', font=font_label, fill=(*DIM, 180))
    y += 52
    snooze_opts = ['Off', '5 min', '9 min', '15 min']
    opt_w = (W - pad * 2 - 30) // 4
    for i, opt in enumerate(snooze_opts):
        ox = pad + i * (opt_w + 10)
        is_active = i == 2
        fill_color = (*TEXT, 220) if is_active else (255, 255, 255, 14)
        draw.rounded_rectangle([ox, y, ox + opt_w, y + 84], radius=24, fill=fill_color)
        bbox = draw.textbbox((0, 0), opt, font=font_body)
        ow = bbox[2] - bbox[0]
        col = (*BG, 240) if is_active else (*DIM, 180)
        draw.text((ox + (opt_w - ow) // 2, y + 24), opt, font=font_body, fill=col)
    y += 136

    # Snooze description
    snooze_body = 'Snooze waits 9 minutes, then the same bird sings again.'
    for line in wrap_text(snooze_body, font_body, W - pad * 2, draw):
        draw.text((pad, y), line, font=font_body, fill=(*DIM, 160))
        y += 42
    y += 60

    # Divider
    draw.line([(pad, y), (W - pad, y)], fill=(*DIM, 40), width=1)
    y += 60

    # Next morning section
    draw.text((pad, y), 'NEXT MORNING', font=font_label, fill=(*DIM, 180))
    y += 60
    draw.text((pad, y), 'Tomorrow at 6:30 AM', font=load_font(SERIF_PATHS, 42), fill=(*TEXT, 230))
    y += 72
    next_body = 'A different bird each morning. Which one is a surprise. Opening the app adds more.'
    for line in wrap_text(next_body, font_body, W - pad * 2, draw):
        draw.text((pad, y), line, font=font_body, fill=(*DIM, 170))
        y += 44
    y += 60

    # Divider
    draw.line([(pad, y), (W - pad, y)], fill=(*DIM, 40), width=1)
    y += 60

    # Status note
    status_note = '30 alarms are set on this phone, through January 24.'
    for line in wrap_text(status_note, font_small, W - pad * 2, draw):
        draw.text((pad, y), line, font=font_small, fill=(*DIM, 140))
        y += 36

    draw_status_bar(canvas)
    draw_tab_bar(canvas, active_tab=1)

    canvas.convert('RGB').save(os.path.join(OUT, out_name))
    print(f'  {out_name}')


def make_library_screen(out_name='03-library.png'):
    canvas = Image.new('RGBA', (W, H), (*BG, 255))
    draw = ImageDraw.Draw(canvas)

    pad = 72
    y = 160

    centered_text(draw, y, 'Birds', load_font(SERIF_PATHS, 56), (*TEXT, 240), shadow=False)
    y += 60
    draw.text((pad, y), '47 birds from North America and Europe. Switch one off',
             font=font_body, fill=(*DIM, 180))
    y += 42
    draw.text((pad, y), 'and it will never wake you.',
             font=font_body, fill=(*DIM, 180))
    y += 72

    # Bird list rows
    birds_to_show = [
        ('wood-thrush.jpg',         'Wood Thrush',          'Hylocichla mustelina',  True,  0.5),
        ('northern-cardinal.jpg',   'Northern Cardinal',    'Cardinalis cardinalis', True,  0.5),
        ('american-robin.jpg',      'American Robin',       'Turdus migratorius',    True,  0.5),
        ('black-capped-chickadee.jpg', 'Black-capped Chickadee', 'Poecile atricapillus', True, 0.5),
        ('carolina-wren.jpg',       'Carolina Wren',        'Thryothorus ludovicianus', True, 0.5),
        ('baltimore-oriole.jpg',    'Baltimore Oriole',     'Icterus galbula',       True,  0.5),
        ('indigo-bunting.jpg',      'Indigo Bunting',       'Passerina cyanea',      False, 0.5),
        ('american-goldfinch.jpg',  'American Goldfinch',   'Spinus tristis',        True,  0.5),
        ('song-sparrow.jpg',        'Song Sparrow',         'Melospiza melodia',     True,  0.5),
    ]

    row_h = 108
    avatar_r = 50
    for bird_file, name, sci, enabled, fx in birds_to_show:
        if y + row_h > H - 160:
            break

        # Separator
        draw.line([(pad, y), (W - pad, y)], fill=(*DIM, 30), width=1)

        # Avatar
        avatar_x, avatar_y = pad, y + (row_h - avatar_r * 2) // 2
        try:
            photo = load_bird_photo(bird_file)
            photo_sq = crop_portrait(photo, avatar_r * 2, avatar_r * 2, fx)
            # Circular mask
            mask = Image.new('L', (avatar_r * 2, avatar_r * 2), 0)
            mask_draw = ImageDraw.Draw(mask)
            mask_draw.ellipse([0, 0, avatar_r * 2, avatar_r * 2], fill=255)
            if not enabled:
                photo_sq = photo_sq.convert('RGBA')
                alpha = photo_sq.getchannel('A')
                new_alpha = alpha.point(lambda x: int(x * 0.4))
                photo_sq.putalpha(new_alpha)
            canvas.paste(photo_sq.convert('RGBA'), (avatar_x, avatar_y), mask)
        except Exception:
            draw.ellipse([avatar_x, avatar_y, avatar_x + avatar_r * 2, avatar_y + avatar_r * 2],
                        fill=(*DIM, 60))

        # Name and sci name
        name_x = pad + avatar_r * 2 + 28
        name_y = y + (row_h - 60) // 2
        name_col = (*TEXT, 200 if enabled else 90)
        sci_col = (*DIM, 160 if enabled else 70)
        draw.text((name_x, name_y), name, font=load_font(SERIF_PATHS, 34), fill=name_col)
        draw.text((name_x, name_y + 44), sci, font=load_font(ITALIC_PATHS, 26), fill=sci_col)

        # Toggle
        tog_x = W - pad - 60
        tog_y = y + (row_h - 36) // 2
        tog_color = (200, 220, 180, 200) if enabled else (100, 90, 80, 100)
        draw.rounded_rectangle([tog_x, tog_y, tog_x + 56, tog_y + 32],
                               radius=16, fill=tog_color)
        knob_x = (tog_x + 28) if enabled else (tog_x + 4)
        draw.ellipse([knob_x, tog_y + 4, knob_x + 24, tog_y + 28], fill=(*BG, 240))

        y += row_h

    draw_status_bar(canvas)
    draw_tab_bar(canvas, active_tab=2)

    canvas.convert('RGB').save(os.path.join(OUT, out_name))
    print(f'  {out_name}')


def make_detail_screen(photo_file, common_name, sci_name, listen_text, marks, habitat, size_desc, focus_x=0.5, out_name='04-detail.png'):
    """Shows the bird detail / scrolled-down view."""
    canvas = Image.new('RGBA', (W, H), (*BG, 255))

    # Photo at top ~38% (partially scrolled state)
    photo_h = int(H * 0.38)
    photo = load_bird_photo(photo_file)
    photo = crop_portrait(photo, W, photo_h, focus_x)
    photo_rgba = photo.convert('RGBA')
    overlay = Image.new('RGBA', (W, photo_h), (0, 0, 0, 0))
    draw_o = ImageDraw.Draw(overlay)
    gradient_rect(draw_o, int(photo_h * 0.45), 0, W, photo_h + 1,
                  BG, 0, BG, 255, steps=80)
    photo_rgba.alpha_composite(overlay)
    canvas.paste(photo_rgba.convert('RGBA'), (0, 0), photo_rgba)

    draw = ImageDraw.Draw(canvas)
    pad = 72
    y = int(photo_h * 0.6)

    # Bird name overlaid on photo fade
    centered_text(draw, y, common_name, load_font(SERIF_PATHS, 76), (*TEXT, 235))
    y += 90
    centered_text(draw, y, sci_name, load_font(ITALIC_PATHS, 32), (*DIM, 210))
    y = photo_h + 36

    def section(title, content_fn):
        nonlocal y
        draw.line([(pad, y), (W - pad, y)], fill=(*DIM, 45), width=1)
        y += 28
        draw.text((pad, y), title, font=font_label, fill=(*DIM, 180))
        y += 50
        content_fn()
        y += 20

    def marks_content():
        nonlocal y
        for mark in marks[:3]:
            draw.ellipse([pad, y + 11, pad + 10, y + 21], fill=(*DIM, 155))
            lines = wrap_text(mark, font_body, W - pad * 2 - 30, draw)
            for line in lines:
                draw.text((pad + 26, y), line, font=font_body, fill=(*TEXT, 185))
                y += 42
            y += 6

    def listen_content():
        nonlocal y
        for line in wrap_text(listen_text, font_body, W - pad * 2, draw):
            draw.text((pad, y), line, font=font_body, fill=(*TEXT, 185))
            y += 42

    def month_content():
        nonlocal y
        months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
        presence = [0, 0, 0, 1, 2, 2, 2, 2, 2, 1, 0, 0]
        cell_w = (W - pad * 2) // 12
        bar_h = 48
        for i, (m, p) in enumerate(zip(months, presence)):
            cx = pad + i * cell_w + cell_w // 2
            alpha = 210 if p == 2 else 85 if p == 1 else 22
            draw.rounded_rectangle([cx - 15, y, cx + 15, y + bar_h], radius=5, fill=(*TEXT, alpha))
            label_col = (*TEXT, 180) if i == 11 else (*FAINT, 150)
            bbox = draw.textbbox((0, 0), m, font=font_small)
            mw = bbox[2] - bbox[0]
            draw.text((cx - mw // 2, y + bar_h + 10), m, font=font_small, fill=label_col)
        y += bar_h + 42

    def habitat_content():
        nonlocal y
        for line in wrap_text(habitat, font_body, W - pad * 2, draw):
            draw.text((pad, y), line, font=font_body, fill=(*TEXT, 185))
            y += 42

    def size_content():
        nonlocal y
        # Three circles: sparrow, this bird, robin
        sizes = [('Sparrow', 32), ('This bird', 52), ('Robin', 52)]
        sizes = [('Sparrow', 32), (common_name.split()[0], 52), ('Robin', 52)]
        cx_positions = [pad + 70, W // 2, W - pad - 70]
        for (name, r), cx in zip(sizes, cx_positions):
            is_self = name == common_name.split()[0]
            if is_self:
                draw.ellipse([cx - r, y, cx + r, y + r * 2], outline=(*TEXT, 220), width=2)
            else:
                draw.ellipse([cx - r, y, cx + r, y + r * 2], outline=(*DIM, 90), width=1)
            bbox = draw.textbbox((0, 0), name, font=font_small)
            nw = bbox[2] - bbox[0]
            draw.text((cx - nw // 2, y + r * 2 + 10), name, font=font_small,
                     fill=(*TEXT, 200) if is_self else (*FAINT, 150))
        y += max(r for _, r in sizes) * 2 + 46

    section('FIELD MARKS', marks_content)
    section('LISTEN FOR', listen_content)
    section('WHEN TO SEE IT', month_content)
    section('WHERE TO LOOK', habitat_content)
    section('SIZE', size_content)

    draw_status_bar(canvas)
    draw_tab_bar(canvas, active_tab=0)

    canvas.convert('RGB').save(os.path.join(OUT, out_name))
    print(f'  {out_name}')


def make_hero_splash(out_name='05-variety.png'):
    """A grid of 4 bird photos with marketing copy — shows the variety of birds."""
    canvas = Image.new('RGBA', (W, H), (*BG, 255))
    draw = ImageDraw.Draw(canvas)

    pad = 32
    gap = 16
    cell_w = (W - pad * 2 - gap) // 2
    cell_h = cell_w

    photos = [
        ('northern-cardinal.jpg',    0.5),
        ('indigo-bunting.jpg',        0.5),
        ('baltimore-oriole.jpg',      0.5),
        ('american-goldfinch.jpg',    0.5),
        ('wood-thrush.jpg',           0.5),
        ('eastern-bluebird.jpg',      0.5),
    ]

    # 2×3 grid
    for i, (photo_file, fx) in enumerate(photos):
        col = i % 2
        row = i // 2
        x = pad + col * (cell_w + gap)
        y = pad + row * (cell_h + gap)
        try:
            photo = load_bird_photo(photo_file)
            cell_photo = crop_portrait(photo, cell_w, cell_h, fx)
            cell_rgba = cell_photo.convert('RGBA')
            # Rounded corners via mask
            mask = Image.new('L', (cell_w, cell_h), 0)
            mask_draw = ImageDraw.Draw(mask)
            mask_draw.rounded_rectangle([0, 0, cell_w, cell_h], radius=28, fill=255)
            canvas.paste(cell_rgba, (x, y), mask)
        except Exception as e:
            draw.rounded_rectangle([x, y, x + cell_w, y + cell_h], radius=28, fill=(*DIM, 60))

    # Dark overlay over bottom half for text
    grid_bottom = pad + 3 * (cell_h + gap) - gap
    overlay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    overlay_draw = ImageDraw.Draw(overlay)
    gradient_rect(overlay_draw, int(grid_bottom * 0.6), 0, W, grid_bottom,
                  BG, 0, BG, 220, steps=100)
    # Solid from grid_bottom to bottom
    overlay_draw.rectangle([0, grid_bottom, W, H], fill=(*BG, 255))
    canvas.alpha_composite(overlay)

    # Marketing copy
    draw = ImageDraw.Draw(canvas)
    y = grid_bottom + 60

    centered_text(draw, y, 'A new bird every morning.', load_font(SERIF_PATHS, 68), (*TEXT, 240), shadow=False)
    y += 100
    centered_text(draw, y, '47 birds and counting.', load_font(SERIF_PATHS, 50), (*DIM, 200), shadow=False)
    y += 80

    body = 'Real field recordings. Field marks. When and where to find it in the wild.'
    max_w = W - 120
    for line in wrap_text(body, font_body, max_w, draw):
        bbox = draw.textbbox((0, 0), line, font=font_body)
        lw = bbox[2] - bbox[0]
        draw.text(((W - lw) // 2, y), line, font=font_body, fill=(*DIM, 180))
        y += 44

    draw_status_bar(canvas)

    canvas.convert('RGB').save(os.path.join(OUT, out_name))
    print(f'  {out_name}')


# --- Main ----------------------------------------------------------------

if __name__ == '__main__':
    print(f'Generating App Store screenshots → {OUT}')
    print(f'  Canvas: {W} × {H}  (iPhone 16 Pro Max / 6.9")')
    print()

    make_today_screen(
        photo_file='wood-thrush.jpg',
        common_name='Wood Thrush',
        sci_name='Hylocichla mustelina',
        label_text="Today's bird",
        fact='One of the finest songsters in North America, its flute-like phrases echo through eastern woodlands at dawn.',
        focus_x=0.5,
        out_name='01-today-wood-thrush.png',
    )

    make_today_screen(
        photo_file='northern-cardinal.jpg',
        common_name='Northern Cardinal',
        sci_name='Cardinalis cardinalis',
        label_text='Who woke you up',
        fact='The male\'s brilliant red plumage and clear, whistled "cheer-cheer-cheer" make it one of the most recognised birds on the continent.',
        focus_x=0.4,
        out_name='02-today-cardinal.png',
    )

    make_alarm_screen(out_name='03-alarms.png')

    make_detail_screen(
        photo_file='american-robin.jpg',
        common_name='American Robin',
        sci_name='Turdus migratorius',
        listen_text='A rich, carolling song — "cheerily, cheer-up, cheerio" — repeated in long phrases. One of the first voices of the morning chorus.',
        marks=[
            'Brick-red to orange breast; darker on males',
            'Dark head with white eye rings and broken white eye arcs',
            'Yellow-orange bill; white tips on outer tail feathers',
        ],
        habitat='Lawns, parks, woodland edges, and gardens. Commonly seen pulling earthworms from the ground after rain.',
        size_desc='About the size of a robin',
        focus_x=0.5,
        out_name='04-detail-robin.png',
    )

    make_hero_splash(out_name='05-variety.png')

    print()
    print('Done. Screenshots in store/screenshots/final/')
    print()
    print('Required App Store size: 1320 × 2868  (iPhone 6.9" — covers all iPhones)')
    print('Upload all 5 to App Store Connect under iPhone 6.9" Display.')
