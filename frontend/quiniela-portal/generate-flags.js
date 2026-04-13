import fetch from "node-fetch";
import fs from "fs-extra";
import sharp from "sharp";

const codes = [
"mx","za","kr","cz","ca","ba","qa","ch","br","ma","ht","gb-sct",
"us","py","au","tr","de","cw","ci","ec","nl","jp","se","tn",
"be","eg","ir","nz","es","cv","sa","uy","fr","sn","iq","no",
"ar","dz","at","jo","pt","cd","uz","co","gb-eng","hr","gh","pa"
];

// mapeo a tus codes
const map = {
  mex:"mx", rsa:"za", kor:"kr", cze:"cz", can:"ca", bih:"ba",
  qat:"qa", sui:"ch", bra:"br", mar:"ma", hai:"ht", sco:"gb-sct",
  usa:"us", par:"py", aus:"au", tur:"tr", ger:"de", cuw:"cw",
  civ:"ci", ecu:"ec", ned:"nl", jpn:"jp", swe:"se", tun:"tn",
  bel:"be", egy:"eg", irn:"ir", nzl:"nz", esp:"es", cpv:"cv",
  ksa:"sa", uru:"uy", fra:"fr", sen:"sn", irq:"iq", nor:"no",
  arg:"ar", alg:"dz", aut:"at", jor:"jo", por:"pt", cod:"cd",
  uzb:"uz", col:"co", eng:"gb-eng", cro:"hr", gha:"gh", pan:"pa"
};

await fs.ensureDir("teams");

for (const [customCode, iso] of Object.entries(map)) {
  const url = `https://flagcdn.com/w320/${iso}.png`;

  const res = await fetch(url);
  const buffer = await res.buffer();

  await sharp(buffer)
    .resize(128, 128, { fit: "cover" })
    .composite([
      {
        input: Buffer.from(
          `<svg width="128" height="128">
            <rect x="0" y="0" width="128" height="64" fill="white" opacity="0.08"/>
          </svg>`
        ),
        blend: "overlay",
      },
    ])
    .webp({ quality: 90 })
    .toFile(`teams/${customCode}.webp`);

  console.log(`✔ ${customCode}`);
}

console.log("🔥 listo");