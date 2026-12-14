"""用 edge-tts（台灣男聲 雲哲 zh-TW-YunJheNeural）把 lines.json 的每一句產生成 mp3，
並寫出 audio/manifest.js。已經有的檔案不重做；旁白改過的句子會換新檔名，舊檔自動刪掉。
用法：pip install edge-tts；python3 tools/gen_audio.py
"""
import asyncio, json, os, sys
import edge_tts

VOICE = 'zh-TW-YunJheNeural'
TOPICS = ['game/whack-a-mole', 'life/home-helper']
PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')


async def one(sem, text, path):
    async with sem:
        for k in range(4):
            try:
                await edge_tts.Communicate(text, VOICE, proxy=PROXY).save(path + '.tmp')
                os.replace(path + '.tmp', path)
                return
            except Exception as e:  # 網路偶爾斷線就重試
                print('retry', k, e, file=sys.stderr)
                await asyncio.sleep(2 + k * 3)
        raise RuntimeError('失敗：' + text)


async def main():
    sem = asyncio.Semaphore(4)
    for t in TOPICS:
        d = os.path.join(t, 'audio')
        lines = json.load(open(os.path.join(d, 'lines.json'), encoding='utf-8'))
        want = {x['h'] for x in lines}
        jobs = [one(sem, x['t'], os.path.join(d, x['h'] + '.mp3')) for x in lines
                if not os.path.exists(os.path.join(d, x['h'] + '.mp3'))]
        await asyncio.gather(*jobs)
        for f in os.listdir(d):
            if f.endswith('.mp3') and f[:-4] not in want:
                os.remove(os.path.join(d, f))
        with open(os.path.join(d, 'manifest.js'), 'w', encoding='utf-8') as f:
            f.write('/* 自動產生（tools/gen_audio.py），不要手改 */\nwindow.NARR_AUDIO=' +
                    json.dumps({'voice': VOICE, 'base': 'audio/', 'files': sorted(want)}) + ';\n')
        print(t, len(lines), '句，新產生', len(jobs))


asyncio.run(main())
