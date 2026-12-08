# 《极速环游》AI 音乐提示词包

编制日期：2026-12-08 ｜ 对应游戏 v1.0.6 ｜ 配套文档：《音乐设计方案.md》

用途：直接粘贴到 AI 音乐工具，生成六首循环 BGM。

---

## 一、开工前必须确认的三件事

### 1. 商用授权

各家授权条款不同，且会变更。**上架前务必读当期官方条款**，重点看两点：

- 免费档生成的曲子是否允许商用（多数仅限个人非商业）
- 商用权是否要求保留订阅（停订后已发布内容是否仍可用）

不要凭印象判断，去官网条款页确认。这一条没过，曲子做得再好也不能用。

### 2. 工具选择

| 工具 | 优势 | 提示词风格 |
|---|---|---|
| Suno | 编曲完整、乐器层次好 | 逗号分隔的风格标签 + 结构标记 |
| Udio | 音质细腻、混响自然 | 自然语言描述 + 标签混合 |
| Stable Audio | 纯器乐稳定、不易出人声 | 自然语言描述为主 |

**推荐 Suno**，本包提示词为其 Custom Mode 编写，同时给了自然语言版本可套用 Udio。

### 3. 参数设置（Suno 为例）

- **Custom Mode**：开启
- **Instrumental**：开启（关键，否则会自己填词）
- **Style of Music**：填下方的「短版标签」
- **Lyrics 框**：填下方「结构标记」，纯音乐也必须填，否则时长不受控
- **Weirdness / Style Influence**：保持默认，调高会破坏风格稳定性
- 每首生成 **3-4 个 take**，选最好的一个。一次成功概率不高，别指望第一个就可用

---

## 二、全局通用设定

以下内容对六首全部适用，写在提示词之外，作为统一的约束：

**共同约束（可加入 Style 框末尾，占约 40 字符）**
```
instrumental only, no vocals, no lyrics, no fade out, seamless loop
```

**共同排除项**（Suno 的 Exclude Styles 框，如有）
```
vocals, singing, choir, spoken word, distorted guitar, heavy metal, dubstep, aggressive drums
```

**共同结构标记**（Lyrics 框，六首通用骨架）
```
[Intro]
[Main Theme]
[Variation]
[Outro]
```

> 说明：Suno 对非标准标记（如 [A段]）响应较差，用 [Intro] / [Main Theme] / [Variation] / [Bridge] / [Outro] 这类通用词更稳。

---

## 三、六首曲目提示词

### BGM-00 · 主菜单《待发》

**短版标签**（Style 框，193 字符）
```
lo-fi hip hop, chillhop, rhodes electric piano, nylon acoustic guitar, soft brushed drums, finger bass, vinyl crackle, rain ambience, mellow, relaxed, warm, 84 bpm, instrumental
```

**长版**（Suno 付费版可填更长风格描述）
```
lo-fi hip hop, chillhop, mellow instrumental, 84 bpm, D major, rhodes electric piano with light tremolo, fingerstyle nylon acoustic guitar arpeggios, soft brushed drums with rimshot, light hi-hat, finger bass on root notes, vinyl crackle texture, faint rain ambience, warm and unhurried, relaxed and inviting, low dynamic range, background music feel, no vocal, no fade out
```

**自然语言版**（Udio / Stable Audio 用）
```
A warm, unhurried lo-fi instrumental at 84 BPM in D major. Rhodes electric piano carries soft chords with light tremolo, a nylon-string acoustic guitar plays loose arpeggios, and brushed drums with rimshot keep a gentle pulse. A finger bass walks the root notes. Vinyl crackle and faint rain sit underneath. The mood is relaxed and quietly expectant, like waiting at the start line on a calm morning. Keep the volume low and the dynamic range narrow so it works as background music. Instrumental only.
```

**结构标记**
```
[Intro: solo rhodes piano and vinyl crackle, 8 bars]
[Main Theme: add soft drums and finger bass, 16 bars]
[Variation: guitar arpeggios move up a third, 8 bars]
[Outro: strip back to piano, return to intro feel]
```

---

### BGM-01 · 翠风平原《风起》

**短版标签**（Style 框，196 字符）
```
folktronica, acoustic guitar strumming, harmonica lead, ukulele, pizzicato strings, glockenspiel accents, shaker, light electronic drums, bright, uplifting, open, 110 bpm, instrumental
```

**长版**
```
folktronica, acoustic guitar strumming as rhythmic backbone, harmonica carrying the main melody with a country highway feel, ukulele doubling in the high register, pizzicato strings as counter melody, glockenspiel shimmer accents, shaker and light electronic four-on-the-floor kick, G major, 110 bpm, bright and open, sense of departure and joy, wide stereo field, no vocal, no fade out
```

**自然语言版**
```
An uplifting folktronica instrumental at 110 BPM in G major. Acoustic guitar strumming drives the rhythm, a harmonica plays the main melody with a rural highway character, ukulele adds sparkle in the high register, and pizzicato strings answer as a counter melody. Glockenspiel accents glint occasionally, suggesting sunlight on wheat. Shaker and a light electronic kick keep the pulse steady. The feeling is bright, open, and pleasantly forward-moving, like setting off across green fields in clear weather. Instrumental only.
```

**结构标记**
```
[Intro: single acoustic guitar notes with wind ambience, 4 bars]
[Main Theme: harmonica melody over strummed guitar, 16 bars]
[Variation: pizzicato strings take the lead, 8 bars]
[Bridge: harmonica and ukulele layered together, 16 bars]
[Outro: return to guitar alone]
```

---

### BGM-02 · 赤金沙海《沙之径》

**短版标签**（Style 框，198 字符）
```
oriental electronic, oud, qanun, ney flute, darbuka, riq tambourine, hijaz scale, arabian desert, sub bass, shaker, mysterious, hypnotic, 118 bpm, instrumental
```

**长版**
```
oriental electronic fusion, E hijaz scale, oud playing short plucked phrases with slides, qanun adding fast ornaments, ney flute holding long breathy tones for an empty desert feel, darbuka and riq tambourine on a maqsum rhythm, deep sub bass supporting the bottom end, continuous shaker, 118 bpm, mysterious and sun-baked, wide open space, ancient and majestic, no vocal, no fade out
```

**自然语言版**
```
A mysterious oriental electronic instrumental at 118 BPM built on the E hijaz scale, with its distinctive augmented second between F and G sharp. An oud plays short plucked phrases with slides, a qanun adds rapid ornaments, and a ney flute holds long breathy tones that evoke an empty desert. Darbuka and riq tambourine drive a maqsum rhythm, with a deep sub bass filling the low end and a continuous shaker on top. The mood is sun-baked, ancient, and hypnotic, like crossing dunes toward distant pyramids. Instrumental only.
```

**结构标记**
```
[Intro: ney flute drone with shaker, 8 bars]
[Main Theme: oud melody over darbuka, 16 bars]
[Variation: fast qanun runs, 8 bars]
[Bridge: full ensemble, sub bass enters, 16 bars]
[Outro: strip to ney flute and shaker]
```

**调参提示**：若生成的曲子丢了中东味道，把 `hijaz scale` 换成 `phrygian dominant, arabic maqam`，或直接加 `middle eastern folk instruments`。

---

### BGM-03 · 幽碧雨林《绿渊》

**短版标签**（Style 框，197 字符）
```
organic house, marimba lead, steel drum, gamelan metallic percussion, congas, bongos, bamboo flute, deep sub bass, jungle ambience, tribal, hypnotic, 122 bpm, instrumental
```

**长版**
```
organic house, tropical tribal electronic, marimba carrying the main melody with warm wooden tone, steel drum as bright counter melody, gamelan metallic percussion for southeast asian mystery, congas and bongos in layered polyrhythm, low bamboo flute holding long tones with breath noise, deep sub bass pushing forward, subtle jungle ambience with water drops and distant birds, A minor with pentatonic colour, 122 bpm, dense and humid, building tension without aggression, no vocal, no fade out
```

**自然语言版**
```
An organic house instrumental at 122 BPM in A minor with pentatonic colour. Marimba carries the main melody with a warm wooden tone, steel drum answers brightly, and gamelan metallic percussion adds a southeast asian mystery. Congas and bongos layer into a polyrhythm, a low bamboo flute holds long breathy tones, and a deep sub bass pushes the track forward. Subtle jungle ambience with water drops and distant birds sits at the very bottom of the mix. The mood is dense, humid, and quietly tense, like driving through a canopy where light comes down in shafts. Instrumental only.
```

**结构标记**
```
[Intro: ambience and single marimba notes, 8 bars]
[Main Theme: marimba melody with congas, 16 bars]
[Variation: bamboo flute long tones with gamelan accents, 8 bars]
[Bridge: steel drum enters, densest layer, 16 bars]
[Outro: melody fragments and fades, 16 bars]
```

**重点提醒**：这首最长最复杂，AI 最容易生成成"均匀铺满"的一坨。如果听感是全程一样密，重新生成，或在结构标记里强行写明 `[Intro: sparse, ambience only]`，让前 8 小节留空。

---

### BGM-04 · 碧波沙滩《潮汐公路》

**短版标签**（Style 框，195 字符）
```
tropical house, steel drum lead, funky guitar upstrokes, soft kick, finger snaps, whistle melody, ocean waves, synth pad, round bass, sunny, relaxed, 120 bpm, instrumental
```

**长版**
```
tropical house, steel drum carrying the signature melody with generous reverb, funky guitar playing offbeat upstrokes, soft kick and finger snaps instead of snare, wide synth pad with slow filter sweep, round electric bass on syncopated lines, whistled melody in the B section, ocean wave samples swelling every 8 bars, F major, 120 bpm, sunny and breezy, spacious mix with plenty of room, effortless and unhurried, no vocal, no fade out
```

**自然语言版**
```
A sunny tropical house instrumental at 120 BPM in F major. A steel drum carries the signature melody with generous reverb, funky guitar plays offbeat upstrokes, and the drums use a soft kick and finger snaps rather than a snare. A wide synth pad sweeps slowly underneath, a round electric bass plays syncopated lines, and a whistled melody appears in the middle section. Ocean wave samples swell every eight bars so the tide breathes with the music. The mood is breezy, effortless, and unhurried, like driving a coastal road with the windows down. Keep the mix spacious and leave silence between the elements. Instrumental only.
```

**结构标记**
```
[Intro: ocean waves and synth pad, 8 bars]
[Main Theme: steel drum melody, 16 bars]
[Variation: whistled melody, 8 bars]
[Bridge: rhythm section only, guitar upstrokes, 8 bars]
[Main Theme: steel drum returns with guitar, 16 bars]
[Outro: return to waves and pad]
```

**重点提醒**：这首是 3 圈长局，最怕"太满"。如果生成结果很吵，把 `spacious mix` 改成 `minimal arrangement, lots of space, sparse instrumentation`。

---

### BGM-05 · 霜雪冰峰《雪线之上》

**短版标签**（Style 框，197 字符）
```
cinematic ambient electronic, glockenspiel lead, glass synth pad, string ensemble, timpani hits, wind ambience, restrained kick, cold, vast, majestic, 126 bpm, instrumental
```

**长版**
```
cinematic ambient electronic, glockenspiel carrying a sparse crystalline melody, glass-textured synth pad with rich high harmonics, hollow electric piano in the mid range, string ensemble swelling in the later section, timpani striking every four bars, continuous wind ambience that rises and falls with the phrases, restrained electronic kick and very light hi-hat, F sharp minor with lydian colour, 126 bpm, cold and vast and majestic, sense of climbing, emotional peak in the final section but achieved through layering not volume, no vocal, no fade out
```

**自然语言版**
```
A cinematic ambient electronic instrumental at 126 BPM in F sharp minor with lydian colour. A glockenspiel plays a sparse crystalline melody like ice catching light, a glass-textured synth pad provides rich high harmonics, and a hollow electric piano fills the mid range. A string ensemble swells in the later section, timpani strikes every four bars for gravity, and continuous wind ambience rises and falls with the phrases. The drums are restrained: a soft kick and very light hi-hat only. The mood is cold, vast, and majestic, with a sense of climbing toward a summit. The emotional peak arrives through added layers and rising register, never through volume or distortion. Instrumental only.
```

**结构标记**
```
[Intro: wind ambience and glass pad, 8 bars]
[Main Theme: sparse glockenspiel melody, 16 bars]
[Variation: electric piano and strings enter, 8 bars]
[Bridge: glockenspiel with strings and timpani, 16 bars]
[Outro: melody rises, then thins to wind alone, 16 bars]
```

**重点提醒**：这是唯一允许有情绪高潮的曲子，但要求"靠叠加而非音量"。AI 常会加失真或重鼓，如果出现，在 Exclude Styles 里补 `epic trailer drums, distorted, aggressive`。

---

## 四、界面音效提示词（短，单独生成）

这三个用 Suno 不一定合适（太短，它倾向生成长曲）。建议用 **Stable Audio** 或 **ElevenLabs Sound Effects**，或用 DAW 手工做。

| 用途 | 提示词 | 时长 |
|---|---|---|
| 倒计时 3-2-1 | `three ascending kick drum hits, each one higher in pitch, tight and clean, ending with a short upward white noise sweep` | 3s |
| 起跑 GO | `short brass stinger with cymbal crash, triumphant, 0.6 seconds` | 1s |
| 通关 | `glockenspiel arpeggio ascending in major key, bright and warm, with reverb tail` | 6s |
| 失败 | `hollow electric piano, three descending notes, muted, slightly disappointed but not harsh` | 2s |

---

## 五、拿到曲子之后必做的三件事

### 1. 裁出干净的循环段

AI 生成的曲子通常 2-4 分钟，带淡入淡出。**直接拿去循环会有断口。**

做法：找出其中 60-80 秒的完整段落（从某小节第一拍开始，到后面某小节第一拍结束），裁掉前后淡入淡出。

### 2. 做成无缝循环

用 ffmpeg 做交叉淡化循环，命令如下（把路径换成你的文件）：

```bash
# 从 8 秒处开始取 64 秒，末尾 2 秒与开头交叉淡化
ffmpeg -i input.mp3 -ss 8 -t 66 -af "afade=t=in:st=0:d=2,areverse,afade=t=in:st=0:d=2,areverse" loop.mp3
```

更可靠的办法是在 Audacity 里手工做：把末尾 2 秒剪下来贴到开头，交叉淡化 2 秒，再导出。虽然麻烦但可控。

**验证方法**：用播放器设成单曲循环，连听三遍。听不到接缝才算过。若听到"咔哒"，说明切口不在过零点，微调几千分之一秒。

### 3. 统一响度

六首曲子响度要接近，否则换图时音量会跳。目标 **-16 LUFS** 左右（手机外放友好）。用 Audacity 的「响度归一化」或 ffmpeg 的 `loudnorm` 滤镜。

```bash
ffmpeg -i input.mp3 -af loudnorm=I=-16:TP=-1.5:LRA=11 output.mp3
```

---

## 六、验收清单

拿到成品，逐条打勾：

- [ ] 全程无人声、无歌词、无 "oh" "yeah" 这类人声碎片
- [ ] 连续循环三遍，听不到接缝或断口
- [ ] 手机外放（不开耳机）时高频不刺耳、低频不糊
- [ ] 六首之间响度一致，切图不突兀
- [ ] 曲风与地图能对应（关掉画面只听音乐，能猜出是哪个场景）
- [ ] 音量压在游戏引擎声之下，不抢戏
- [ ] 商用授权条款已确认，留好凭证
- [ ] 文件为 mp3 128kbps 或 ogg，单曲不超过 1.5MB

---

## 七、常见问题

**生成的曲子有人声怎么办**
Instrumental 开关没开，或 AI 仍加了人声碎片。在 Exclude Styles 加 `vocals, humming, vocal chops, breathing, adlibs`，重新生成。

**风格不统一，五首不像一套游戏**
这是 AI 生成的固有问题。补救办法：六首的 Style 框里都保留同一组共性标签 `electronic production, wide stereo, clean mix, instrumental, no fade out`，用这组标签把它们"焊"在同一个音响空间里。

**生成的曲子太满、太吵**
加 `sparse arrangement, minimal instrumentation, lots of space`，或降低乐器数量描述。

**循环点找不到干净切口**
换生成 take。AI 曲目的段落边界不一定规整，多试几个 take 找一个段落清晰的。

**想要更长（80 秒以上）**
Suno 可以续写（Extend），但接缝需后期处理。更简单：生成后取 64 秒段落循环，长局的耐听性靠配器留白解决，不靠时长。

---

## 八、优先级

时间有限就按这个顺序生成：

1. **BGM-01 翠风平原** —— 第一关，所有人都会听到，定调
2. **BGM-00 主菜单** —— 停留时间最长
3. **BGM-04 碧波沙滩** —— 3 圈长局，耐听最重要
4. **BGM-02 赤金沙海**
5. **BGM-05 霜雪冰峰**
6. **BGM-03 幽碧雨林** —— 最复杂，最后做

前两首满意了，说明提示词方向对，后面照做即可。如果第一首就不满意，先调提示词，不要急着做完全部六首。