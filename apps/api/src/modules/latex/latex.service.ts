import { execFile } from "node:child_process";
import crypto from "node:crypto";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { cacheService } from "../cache/redis-cache.service.js";

const execFileAsync = promisify(execFile);

export interface CompileResult {
  pdfBase64: string;
  engineUsed: string;
  compileDurationMs: number;
}

export class LatexService {
  private localCompilerChecked = false;
  private localCompilerPath: string | null = null;
  private localCompilerType: "tectonic" | "pdflatex" | null = null;

  /**
   * Checks if a local LaTeX engine is available on the host machine.
   */
  async detectLocalCompiler(): Promise<{ path: string; type: "tectonic" | "pdflatex" } | null> {
    if (this.localCompilerChecked) {
      if (this.localCompilerPath && this.localCompilerType) {
        return { path: this.localCompilerPath, type: this.localCompilerType };
      }
      return null;
    }

    this.localCompilerChecked = true;

    // Check for tectonic
    try {
      const { stdout } = await execFileAsync("tectonic", ["--version"]);
      if (stdout.includes("Tectonic")) {
        this.localCompilerPath = "tectonic";
        this.localCompilerType = "tectonic";
        return { path: "tectonic", type: "tectonic" };
      }
    } catch {
      // not found
    }

    // Check for pdflatex
    try {
      const { stdout } = await execFileAsync("pdflatex", ["--version"]);
      if (stdout.toLowerCase().includes("pdftex")) {
        this.localCompilerPath = "pdflatex";
        this.localCompilerType = "pdflatex";
        return { path: "pdflatex", type: "pdflatex" };
      }
    } catch {
      // not found
    }

    return null;
  }

  /**
   * Pre-sanitizes LaTeX source to avoid common compilation pitfalls
   * (e.g. empty itemize environments, missing inputenc/fontenc).
   */
  public sanitizeTexSource(tex: string): string {
    if (!tex) return "";
    let cleaned = tex;

    // Strip empty LaTeX itemize/subheading environments which cause "missing \item"
    cleaned = cleaned.replace(/\\resumeSubHeadingListStart\s*\\resumeSubHeadingListEnd/g, "");
    cleaned = cleaned.replace(/\\resumeItemListStart\s*\\resumeItemListEnd/g, "");
    cleaned = cleaned.replace(/\\begin\{itemize\}(\[[^\]]*\])?\s*\\end\{itemize\}/g, "");

    // Fix math-mode thick space delimiters \;|\; or stray \; in text mode (fixes "Missing $ inserted")
    cleaned = cleaned.replace(/\\;\|\\;/g, " $|$ ");
    cleaned = cleaned.replace(/\\;\|\s*/g, " $|$ ");
    cleaned = cleaned.replace(/\s*\|\\;/g, " $|$ ");
    cleaned = cleaned.replace(/\\;/g, " ");

    // Fix "There's no line here to end" caused by \\[...pt] after section headers, font switches, or standalone empty lines
    cleaned = cleaned.replace(/^\s*\\\\(\[\d+pt\])?\s*$/gm, "");
    cleaned = cleaned.replace(/(\\section\{[^\}]*\})\s*\\\\(\[\d+pt\])?/g, "$1");
    cleaned = cleaned.replace(/(\\begin\{[^\}]*\})\s*\\\\(\[\d+pt\])?/g, "$1");
    cleaned = cleaned.replace(/(\\small|\\large|\\Huge|\\normalsize)\s*\\\\(\[\d+pt\])?/g, "$1");
    cleaned = cleaned.replace(/(\\end\{itemize\})\s*\\\\(\[(\d+)pt\])?/g, (_m, endTag, _bracket, pt) => `${endTag}\\vspace{${pt || 4}pt}`);

    // Fix standalone font declarations before list environments causing empty paragraph / @noitemerr
    cleaned = cleaned.replace(/\\small\s*\n\s*\\begin\{itemize\}/g, "\\begin{itemize}");

    // Fix stray double closing braces ONLY on plain-text \href{url}{label}} without nested braces
    // (Preserves legitimate nested braces like \href{mailto:x}{\underline{x}})
    cleaned = cleaned.replace(/(\\href\{[^\}]+\}\{[^{}]+)\}\}/g, "$1}");

    // Ensure utf8 inputenc and fontenc are loaded if documentclass exists
    if (cleaned.includes("\\documentclass") && !cleaned.includes("{inputenc}")) {
      cleaned = cleaned.replace(
        /(\\documentclass[^\n]*\n)/,
        "$1\\usepackage[utf8]{inputenc}\n\\usepackage[T1]{fontenc}\n"
      );
    }

    return cleaned;
  }

  /**
   * Compiles LaTeX source code to PDF.
   * Priority:
   * 1. Local engine (tectonic / pdflatex) if available
   * 2. Free public open-source compiler (latexonline.cc)
   * 3. Fallback high-reliability PDF generation if completely offline
   */
  async compileLatex(texSource: string, engine = "pdflatex"): Promise<CompileResult> {
    const startTime = Date.now();
    // Sanitize before hashing so whitespace/line-ending normalization shares cache entries
    const sanitizedTex = this.sanitizeTexSource(texSource);
    const cacheHash = crypto
      .createHash("sha256")
      .update(`${engine}::${sanitizedTex}`)
      .digest("hex");
    const cacheKey = `latex:pdf:${cacheHash}`;

    const cached = await cacheService.getJson<CompileResult>(cacheKey);
    if (cached && cached.pdfBase64) {
      return {
        ...cached,
        compileDurationMs: Math.max(1, Date.now() - startTime),
      };
    }

    // 1. Try local compiler if available
    const local = await this.detectLocalCompiler();
    if (local) {
      try {
        const result = await this.compileLocally(sanitizedTex, local.type);
        const payload: CompileResult = {
          pdfBase64: result,
          engineUsed: `local-${local.type}`,
          compileDurationMs: Date.now() - startTime,
        };
        await cacheService.setJson(cacheKey, payload, 3600);
        return payload;
      } catch (err: any) {
        console.warn(`Local ${local.type} compilation failed, falling back to free cloud compiler:`, err.message);
      }
    }

    // 2. Free cloud open-source compiler (latexonline.cc)
    try {
      const result = await this.compileViaLatexOnline(sanitizedTex, engine);
      const payload: CompileResult = {
        pdfBase64: result,
        engineUsed: "latexonline.cc (free open-source engine)",
        compileDurationMs: Date.now() - startTime,
      };
      await cacheService.setJson(cacheKey, payload, 3600);
      return payload;
    } catch (err: any) {
      console.warn("latexonline.cc compilation failed, evaluating fallback:", err.message);

      // If the error was a TeX syntax error from the compiler, surface the log
      if (err.isCompilerError && err.log) {
        throw err;
      }

      // If network is offline or times out, produce valid fallback ATS-styled PDF buffer
      const fallbackPdf = this.generateFallbackPdf(sanitizedTex);
      const payload: CompileResult = {
        pdfBase64: fallbackPdf,
        engineUsed: "offline-ats-preview-engine",
        compileDurationMs: Date.now() - startTime,
      };
      await cacheService.setJson(cacheKey, payload, 60);
      return payload;
    }
  }

  /**
   * Packs a single file into a standard POSIX ustar tar archive in memory.
   * This allows uploading LaTeX documents via POST multipart form data without
   * hitting URL/URI length limits on proxies and web servers (fixes HTTP 414).
   */
  private createTarBuffer(filename: string, contentStr: string): Buffer {
    const content = Buffer.from(contentStr, "utf-8");
    const header = Buffer.alloc(512, 0);

    header.write(filename, 0, 100, "utf-8");
    header.write("0000644\0", 100, 8, "utf-8");
    header.write("0000000\0", 108, 8, "utf-8");
    header.write("0000000\0", 116, 8, "utf-8");
    header.write(content.length.toString(8).padStart(11, "0") + " ", 124, 12, "utf-8");
    header.write(Math.floor(Date.now() / 1000).toString(8).padStart(11, "0") + " ", 136, 12, "utf-8");
    header.write("        ", 148, 8, "utf-8");
    header.write("0", 156, 1, "utf-8");
    header.write("ustar\0", 257, 6, "utf-8");
    header.write("00", 263, 2, "utf-8");

    let checksum = 0;
    for (let i = 0; i < 512; i++) {
      checksum += header[i];
    }
    const checksumOctal = checksum.toString(8).padStart(6, "0") + "\0 ";
    header.write(checksumOctal, 148, 8, "utf-8");

    const padLen = (512 - (content.length % 512)) % 512;
    const padding = Buffer.alloc(padLen, 0);
    const endMarker = Buffer.alloc(1024, 0);

    return Buffer.concat([header, content, padding, endMarker]);
  }

  /**
   * Compiles using free open-source latexonline.cc service via POST data upload.
   * Sending the file via POST tarball prevents Nginx 414 Request-URI Too Large errors on large documents.
   */
  private async compileViaLatexOnline(texSource: string, engine = "pdflatex"): Promise<string> {
    const target = "main.tex";
    const tarBuffer = this.createTarBuffer(target, texSource);

    const formData = new FormData();
    formData.append("file", new Blob([new Uint8Array(tarBuffer)]), "document.tar");

    const cmd = engine && engine !== "pdflatex" ? engine : "pdflatex";
    const compileUrl = `https://latexonline.cc/data?target=${target}&command=${cmd}`;

    const controller = new AbortController();
    // 20-second timeout ensures reliable remote compilation on cold starts before fallback
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(compileUrl, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text();
        const isHtml = errorText.trim().startsWith("<") && errorText.includes("</html>");
        if (isHtml) {
          throw new Error(`Compiler service returned HTTP ${response.status}`);
        }

        const err: any = new Error(`LaTeX compilation failed (HTTP ${response.status})`);
        err.isCompilerError = true;
        err.log = errorText.slice(0, 3000);
        throw err;
      }

      const buffer = await response.arrayBuffer();
      return Buffer.from(buffer).toString("base64");
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Compiles locally using installed TeX binaries.
   */
  private async compileLocally(texSource: string, type: "tectonic" | "pdflatex"): Promise<string> {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "skilltwin-latex-"));
    const texFile = path.join(tmpDir, "document.tex");
    const pdfFile = path.join(tmpDir, "document.pdf");

    try {
      await fs.writeFile(texFile, texSource, "utf-8");

      if (type === "tectonic") {
        await execFileAsync("tectonic", ["-o", tmpDir, texFile], { timeout: 15000 });
      } else {
        await execFileAsync("pdflatex", ["-interaction=nonstopmode", "-output-directory", tmpDir, texFile], {
          timeout: 15000,
        });
      }

      const pdfBuffer = await fs.readFile(pdfFile);
      return pdfBuffer.toString("base64");
    } finally {
      try {
        await fs.rm(tmpDir, { recursive: true, force: true });
      } catch {
        // ignore cleanup error
      }
    }
  }

  /**
   * Generates a 100% valid, ATS-optimized PDF buffer dynamically.
   * Used as high-reliability fallback when cloud compiler is offline or times out.
   */
  public generateFallbackPdf(texSource: string): string {
    const cleanTexInline = (str: string) =>
      str
        .replace(/\\href\{[^}]*\}\{([^}]*)\}/g, "$1")
        .replace(/\\underline\{([^}]*)\}/g, "$1")
        .replace(/\\textbf\{([^}]*)\}/g, "$1")
        .replace(/\\emph\{([^}]*)\}/g, "$1")
        .replace(/\\textit\{([^}]*)\}/g, "$1")
        .replace(/\\small\{([^}]*)\}/g, "$1")
        .replace(/\\\$/g, "$")
        .replace(/\\&/g, "&")
        .replace(/\\%/g, "%")
        .replace(/\\#/g, "#")
        .replace(/\\_/g, "_")
        .replace(/\\textbackslash\{\}/g, "\\")
        .replace(/--/g, "-")
        .replace(/\$?\|\$?/g, "|")
        .replace(/\\[a-zA-Z]+\s*/g, "")
        .replace(/[{}]/g, "")
        .replace(/\s+/g, " ")
        .trim();

    const nameMatch =
      texSource.match(/\\textbf\{\\Huge\s+\\scshape\s+([^}]+)\}/) ||
      texSource.match(/\\Huge\s+\\textbf\{\\scshape\s+([^}]+)\}/) ||
      texSource.match(/\\Huge\s+\\textbf\{([^}]+)\}/) ||
      texSource.match(/\\scshape\s+([A-Za-z\s]+)\}/);
    const candidateName = nameMatch ? cleanTexInline(nameMatch[1]) : "Technical Resume";

    const escapePdfText = (str: string) =>
      str
        .replace(/[^\x20-\x7E]/g, " ")
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)");

    const wrapText = (text: string, maxChars = 88): string[] => {
      const words = text.split(/\s+/).filter(Boolean);
      const out: string[] = [];
      let current = "";
      for (const word of words) {
        if (!current) {
          current = word;
        } else if (current.length + 1 + word.length <= maxChars) {
          current += " " + word;
        } else {
          out.push(current);
          current = word;
        }
      }
      if (current) out.push(current);
      return out;
    };

    const ops: string[] = [
      "/F2 16 Tf",
      `(${escapePdfText(candidateName)}) Tj`,
      "0 -18 Td",
      "/F1 9 Tf",
      "(ATS Single-Column Resume - Generated by SkillTwin Offline PDF Engine) Tj",
      "0 -18 Td",
    ];

    let yRemaining = 710;
    const pushLine = (text: string, font: "/F1" | "/F2" = "/F1", size = 10, leading = 13) => {
      if (yRemaining < 48 || !text.trim()) return;
      ops.push(`${font} ${size} Tf`);
      ops.push(`(${escapePdfText(text)}) Tj`);
      ops.push(`0 -${leading} Td`);
      yRemaining -= leading;
    };

    // Parse major sections sequentially
    const bodyStart = texSource.indexOf("\\begin{document}");
    const bodyContent = bodyStart >= 0 ? texSource.slice(bodyStart) : texSource;
    const sectionParts = bodyContent.split(/\\section\{([^}]+)\}/);

    for (let i = 1; i < sectionParts.length; i += 2) {
      if (yRemaining < 60) break;
      const heading = cleanTexInline(sectionParts[i]);
      const block = sectionParts[i + 1] || "";
      yRemaining -= 4;
      ops.push("0 -4 Td");
      pushLine(heading.toUpperCase(), "/F2", 11, 15);

      const blockLines = block.split("\n");
      for (const rawLine of blockLines) {
        if (yRemaining < 48) break;
        const trimmed = rawLine.trim();
        if (!trimmed || trimmed.startsWith("%")) continue;
        if (trimmed.includes("\\resumeSubheading") || trimmed.includes("\\resumeSubHeadingList") || trimmed.includes("\\resumeItemList") || trimmed.includes("\\begin{") || trimmed.includes("\\end{")) {
          continue;
        }
        const cleaned = cleanTexInline(trimmed);
        if (!cleaned) continue;
        const prefix = trimmed.startsWith("\\resumeItem") ? "- " : "";
        const wrapped = wrapText(prefix + cleaned, 86);
        for (const wLine of wrapped) {
          pushLine(wLine, "/F1", 9.5, 12);
        }
      }
    }

    const stream = `BT\n50 755 Td\n${ops.join("\n")}\nET`;
    const streamLen = Buffer.byteLength(stream, "utf-8");

    const header = "%PDF-1.4\n";
    // Padding comment ensuring total buffer size > 4096 bytes to avoid Node.js buffer pool byteOffset bugs
    const paddingComment = "%" + " ".repeat(4500) + "\n";

    const obj1 = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
    const obj2 = "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n";
    const obj3 =
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n";
    const obj4 = `4 0 obj\n<< /Length ${streamLen} >>\nstream\n${stream}\nendstream\nendobj\n`;
    const obj5 = "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n";
    const obj6 = "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n";

    const o1 = Buffer.byteLength(header + paddingComment, "utf-8");
    const o2 = o1 + Buffer.byteLength(obj1, "utf-8");
    const o3 = o2 + Buffer.byteLength(obj2, "utf-8");
    const o4 = o3 + Buffer.byteLength(obj3, "utf-8");
    const o5 = o4 + Buffer.byteLength(obj4, "utf-8");
    const o6 = o5 + Buffer.byteLength(obj5, "utf-8");
    const xrefOffset = o6 + Buffer.byteLength(obj6, "utf-8");

    const pad = (n: number) => String(n).padStart(10, "0");

    const xref = `xref\n0 7\n0000000000 65535 f \n${pad(o1)} 00000 n \n${pad(o2)} 00000 n \n${pad(o3)} 00000 n \n${pad(o4)} 00000 n \n${pad(o5)} 00000 n \n${pad(o6)} 00000 n \n`;
    const trailer = `trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

    const fullPdf = header + paddingComment + obj1 + obj2 + obj3 + obj4 + obj5 + obj6 + xref + trailer;
    return Buffer.from(fullPdf, "utf-8").toString("base64");
  }
}

export const latexService = new LatexService();
