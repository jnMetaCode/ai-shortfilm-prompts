"""Observed beats in four existing MiniMax previews and a two-take OpenShorts scene."""

ARCHIVE = "https://github.com/jnMetaCode/agency-orchestrator"
REV = "18607c87c857f9ccb9ad404d21d657f59fa1c124"
SOURCE = f"{ARCHIVE}/blob/{REV}/website/public/video-previews/"
SCRIPT = f"{ARCHIVE}/blob/{REV}/scripts/gen-video-previews.mjs"
STORE = "https://github.com/jnMetaCode/openshorts/tree/e940fc320396e7a171138844ddb0767a2e2946a7/docs/cases/drama-convenience-store"
STORE_POSTERS = [("store-local-draft-q2", 5.6), ("store-cloud-agnes", 11.2)]


def preview(slug, names, note, cues, retry):
    meta = ["MiniMax-H3 · 768P · 16:9 · 请求 4 秒，预览 4.46 秒",
            "MiniMax-H3 · 768P · 16:9 · 4 s requested, 4.46 s preview",
            "MiniMax-H3 · 768P · 16:9 · 設定4秒、プレビュー4.46秒"]
    return slug, names, meta, note, cues, retry


PREVIEWS = [
    preview("product-commercial", ["商品广告 · 机械腕表", "Product · Mechanical watch", "商品広告 · 機械式腕時計"],
        ["10 秒的四个节拍压进了 4 秒。看表冠与手指的接触点。", "Four beats written for 10 seconds share a four-second request. Watch the crown.", "10秒分の4拍を4秒で生成。指と竜頭の接点に注目。"],
        [(0.25, ["侧光扫过表壳", "Side light on the case", "ケースに横から光"],
          ["低机位拍到了桌面和金属边缘的亮线。", "A low angle catches the tabletop and a bright metal edge.", "低い位置から机と金属の縁の光が見える。"]),
         (1.25, ["手指上链", "Wind the crown", "竜頭を巻く"],
          ["手指靠近表冠，难以确认是否转动。", "The finger reaches the crown. Rotation is unclear.", "指は竜頭に届くが、回転は判別しにくい。"]),
         (2.75, ["看清秒针", "Show the second hand", "秒針を見せる"],
          ["镜面反光遮住了部分表盘，秒针难辨。", "Glass reflections obscure the dial and second hand.", "風防に反射があり、秒針が見えにくい。"]),
         (4.1, ["手离开，腕表静止", "Hand withdraws", "手を離す"],
          ["手已离开，两端表带仍在画外。", "The hand is gone. Both strap ends are cropped.", "手が消え、バンドの両端は画面外に残る。"])],
        ["单拍上链。固定侧面机位，让表冠刻纹旋转半圈。", "Isolate winding. Lock the side view and turn the ridged crown half a turn.", "巻き上げだけを横から固定で撮り、竜頭の溝が半回転するよう指定する。"]),
    preview("drone-fpv", ["旅行风光 · 峡谷航拍", "Travel · Canyon flight", "旅の風景 · 峡谷の空撮"],
        ["原稿约 10 秒。注意近处岩壁掠过的速度和远处河道的出现时机。", "The script spans 10 seconds. Compare passing rock edges with the first glimpse of the river.", "原稿は約10秒。岩が流れる速さと川が見える瞬間を比べる。"],
        [(0.25, ["日出时贴地前飞", "Skim rock at sunrise", "日の出の岩場を低空飛行"],
          ["低斜光把前景的红岩照亮了。", "Low sunlight picks out the red ledge.", "低い日差しが手前の赤岩を照らす。"]),
         (1.75, ["俯冲入谷", "Dive into the canyon", "谷へ急降下"],
          ["画面倾斜，近处岩壁出现运动模糊。", "The view banks and nearby rock blurs.", "画面が傾き、近くの岩がぶれる。"]),
         (2.75, ["穿过狭缝", "Thread the gap", "隙間を抜ける"],
          ["河道已经露出，更像掠过缝顶，缺少两侧岩壁的包围感。", "The river appears early. The flight skims over the gap, with little enclosure.", "川が早く見え、両側を岩に囲まれるよりも隙間の上を飛ぶ印象。"]),
         (4.1, ["拉升揭露山谷", "Reveal the valley", "谷の全景を見せる"],
          ["弯曲的河道和明亮的地平线同时入画。", "A winding river and bright horizon share the frame.", "蛇行する川と明るい地平線が同時に見える。"])],
        ["把河道推迟到最后一秒才出现，穿缝时左右两边都保留岩壁。", "Keep rock on both edges and hide the river until the final second.", "画面の両端に岩を残し、最後の1秒で初めて川を見せる。"]),
    preview("pet-lifetime-narrative", ["萌宠 · 一起长大", "Pets · Growing up", "ペット · 一緒に育つ"],
        ["七镜的一生压进一个短片。找找能认出同一只狗的细节。", "Seven shots span a lifetime. What identifies the same dog across cuts?", "一生を描く7カットの短縮版。同じ犬だとわかる目印を探す。"],
        [(0.25, ["初见纸箱里的小狗", "Meet the puppy", "箱の子犬と出会う"],
          ["条纹衫男孩蹲在纸箱旁，两个主体都清楚。", "The boy in stripes crouches by the box. Both subjects read clearly.", "しま柄の服の少年が箱の横にしゃがみ、両方がよく見える。"]),
         (1.25, ["草地玩耍", "Play on grass", "草地で遊ぶ"],
          ["场景切到草地，能看到孩子和狗一起活动。", "A cut to grass keeps child and dog together.", "草地に切り替わり、子供と犬が一緒に動く。"]),
         (2.25, ["长大后室内陪伴", "Stay close in adulthood", "大人になっても寄り添う"],
          ["成人在室内抚摸狗，项圈细节难以核对。", "An adult pets the dog indoors. Collar details are hard to match.", "室内で大人が犬をなでる。首輪の一致は判断しにくい。"]),
         (4.1, ["回到门槛", "Return to the doorway", "戸口に戻る"],
          ["门外只剩远去的人影。此前白嘴的老狗一闪而过，难以核对是否同一只。", "A figure recedes outside. The preceding glimpse of a grey muzzle is too brief to confirm the dog’s identity.", "戸口に遠ざかる人影が残る。直前に白い口元が一瞬映るが、同じ犬か確認しにくい。"])],
        ["先拍纸箱边的相遇。每次跨年都复用同一枚项圈扣的近景。", "Film the first meeting separately. Repeat a close-up of the same buckle across time jumps.", "出会いを独立したカットにする。年をまたぐたびに同じ首輪の金具に寄る。"]),
    preview("micro-drama", ["短剧 · 辞职信", "Drama · The resignation", "短編ドラマ · 辞表"],
        ["原稿为 12 秒竖屏，生成设置为 4 秒横屏。无声预览只能检查口型动作和切镜。", "A 12-second vertical script met a four-second landscape setting. These silent frames cannot verify the spoken line.", "原稿は縦12秒、生成設定は横4秒。無音なのでセリフの内容は確認できない。"],
        [(0.25, ["辞职信拍到桌上", "Slam down a letter", "辞表を机にたたきつける"],
          ["桌边有白纸，拍下去的动作不清楚。", "White paper is visible. The impact is unclear.", "白い紙は見えるが、たたきつける動きは曖昧。"]),
         (1.75, ["女子开口", "She speaks", "女性が話し始める"],
          ["面部近景能看到嘴唇动作。", "The close-up shows her lips moving.", "顔の寄りで唇の動きがわかる。"]),
         (2.75, ["切对方反应", "Cut to his reaction", "相手の反応へ切り返す"],
          ["画面仍停留在女子脸上。", "The camera still holds on her face.", "まだ女性の顔を映している。"]),
         (4.1, ["男人推过照片", "Slide a photo across", "男性が写真を差し出す"],
          ["反打里男人的手边有照片，推到对面的过程不清楚，未切回女子的反应。", "His hand is by a photo. The slide across the desk is unclear and there is no cut back to her.", "男性の手元に写真がある。押し出す動作は曖昧で、女性の反応には戻らない。"])],
        ["先统一画幅，再为推照片留一个独立的手部特写。", "Match the aspect ratio first. Give the photo its own insert shot.", "縦横比をそろえてから、写真を押す手元を別カットにする。"])
]
