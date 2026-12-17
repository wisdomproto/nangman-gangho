# 낭만강호 배경음악

로컬 ACE Music으로 이번 버전 전용 연주곡 여섯 개를 생성하고 세 개를 골랐다. 원본 게임의 오디오나 외부 녹음을 입력하지 않았다. 아래는 생성 시 요청한 악기와 템포다. 실제 녹음이나 실측 BPM을 나타내지 않는다.

| 장면 | 파일 | 시드 | 요청 길이 | 사용 구간 | 끝부분 교차 페이드 | 이득 |
| --- | --- | --- | --- | --- | --- | --- |
| 기본 전장 | [bamboo.mp3](../bamboo.mp3) | 83972 | 96초 | 5.38–86.28초 | 450 ms | +0.18 dB |
| 관문 | [pass.mp3](../pass.mp3) | 813982 | 70초 | 8.88–65.14초 | 520 ms | −0.30 dB |
| 보스 | [summit.mp3](../summit.mp3) | 459751 | 54초 | 1.04–48.32초 | 290 ms | −1.27 dB |

48 kHz 스테레오 음원에서 시작과 끝의 주파수 대역별 에너지가 비슷한 지점을 골랐다. 끝부분과 시작 직전 구간을 코사인·사인 곡선으로 섞은 다음 44.1 kHz, 160 kbps MP3로 변환했다. 게임에서는 [sound.js](../sound.js)가 장면 전환과 반복 재생을 담당한다.

## 기본 전장

Instrumental wuxia adventure soundtrack, lively and heartwarming, bright D major pentatonic, 108 bpm, 4/4. Immediately a memorable lyrical bamboo dizi melody with graceful slides and trills over nimble pipa picking and flowing guzheng arpeggios. Warm chamber strings pulse underneath, light woodblocks and frame drum driving an easy galloping rhythm. Erhu takes the melody for the second phrase, then a soaring flute reprise. Rich acoustic orchestration, clear open stereo, natural concert hall ambience, gentle transients, instrumental throughout.

## 관문

Instrumental cinematic orchestral score, passionate wuxia hero theme at 126 BPM in 4/4. Deep resonant Chinese war drums set a surging pulse from the downbeat. Violins and cellos play a driving measured galloping ostinato under an expressive soaring solo erhu melody with a full sweeping string section in answer. Fast guzheng flourishes, crisp dry pipa and soft bamboo flute countermelody. Romantic, resolute, full of momentum and noble emotion. Recorded acoustic symphony, film soundtrack, lush spacious stereo hall and dynamic percussion. Instrumental only.

## 보스

Instrumental epic orchestral final battle soundtrack, dark Chinese martial arts fantasy. Full force opening fortissimo, relentless low string ostinato in D minor, massive Chinese war drums and taiko in an urgent driving 6/8 rhythm, fierce staccato strings, rhythmic pounding cellos and resounding heroic low brass in call and response. Virtuoso high bowed strings soar above driving drums and fast plucked guzheng runs. Dramatic crescendo, terrifying and majestic, muscular cinematic symphonic orchestra, dynamic and powerful wide stereo with natural resonance, instrumental.
