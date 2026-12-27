"""Decode each local sample and detect missing, corrupt, or silent files."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from subprocess import run, PIPE
import json,sys
import re
paths=list(Path("public/audio").glob('*.mp3'))+[Path(f'public/voice/{v}.mp3') for v in json.loads(Path("src/voices.json").read_text()).values()]
def check(path):
 if not path.exists():return (str(path),'missing')
 result=run(['ffmpeg','-hide_banner','-nostdin','-i',str(path),'-filter:a','volumedetect','-f','null','-'],stderr=PIPE,text=True)
 peak=re.search(r'max_volume: ([-.0-9]+) dB',result.stderr)
 if result.returncode or not peak or float(peak[1])< -38:return (str(path),'low or corrupt')
if __name__=='__main__':
 with ThreadPoolExecutor(max_workers=3) as pool:
  files=paths[int(sys.argv[1]):int(sys.argv[2])] if len(sys.argv)>1 else paths
  errors=[error for error in pool.map(check,files) if error]
 print('Audio decoded',len(files),'issues',len(errors),errors[:35])
 sys.exit(bool(errors))
