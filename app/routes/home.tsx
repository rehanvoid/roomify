import type { Route } from "./+types/home";
import Navbar from "../../components/Navbar";
import { ArrowRight, ArrowUp, ArrowUpRight, Clock, Layers } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const isSupportedFloorPlan = (file: File) =>
  /\.(pdf|dwg|jpe?g)$/i.test(file.name) || ["application/pdf", "image/jpeg"].includes(file.type);

export function meta({}: Route.MetaArgs) {
  return [
    { title: "New React Router App" },
    { name: "description", content: "Welcome to React Router!" },
  ];
}

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileReaderRef = useRef<FileReader | null>(null);

  useEffect(() => () => {
    const reader = fileReaderRef.current;
    fileReaderRef.current = null;
    reader?.abort();
  }, []);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const nextFile = input.files?.[0];

    if (!nextFile) return;

    const pendingReader = fileReaderRef.current;
    fileReaderRef.current = null;
    pendingReader?.abort();

    if (nextFile.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setUploadError("Files must be 10 MB or smaller.");
      input.value = "";
      return;
    }

    if (!isSupportedFloorPlan(nextFile)) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setUploadError("Please choose a PDF, DWG, or JPG file.");
      input.value = "";
      return;
    }

    setSelectedFile(nextFile);
    setPreviewUrl(null);
    setUploadError(null);

    const reader = new FileReader();
    fileReaderRef.current = reader;
    reader.onload = () => {
      if (fileReaderRef.current !== reader) return;

      const isJpg = nextFile.type === "image/jpeg" || /\.jpe?g$/i.test(nextFile.name);
      setPreviewUrl(isJpg && typeof reader.result === "string" ? reader.result : null);
      fileReaderRef.current = null;
    };
    reader.onerror = () => {
      if (fileReaderRef.current !== reader) return;

      setSelectedFile(null);
      setPreviewUrl(null);
      setUploadError("Unable to read this file. Please try selecting it again.");
      input.value = "";
      fileReaderRef.current = null;
    };
    reader.onabort = () => {
      if (fileReaderRef.current === reader) fileReaderRef.current = null;
    };
    reader.readAsDataURL(nextFile);
  };

  return (
    <div className="home">
        <Navbar />
        <section className="hero">
          <div className="announce">
            <div className="dot">
                <div className="pulse"></div>
            </div>

            <p>Introducing Roomify 2.0</p>
          </div>

          <h1>Build beautiful spaces at the speed of thought with Roomify 2.0</h1>

          <p className="subtitle">
            Roomify is an AI-first design envoironment that helps you visualize, render, and ship architectural projects faster than ever.
          </p>

          <div className="actions">
            <a href="#upload" className="cta">Start Building <ArrowRight className="icon" />
            </a>
            <button className="demo">
              Watch demo
            </button>
          </div>  
          <div id="upload" className="upload-shell">
            <div className="grid-overlay"/>

              <div className="upload-card">
                  <div className="upload-head">
                      <div className="upload-icon">
                          <Layers className="icon" />
                      </div>
                      <h3>Upload your floor plan</h3>
                      <p>Supports PDF, DWG, and JPG formats upto 10MB</p>
                  </div>
                  <div className="upload-control">
                    <input
                      id="floor-plan-upload"
                      className="upload-input"
                      type="file"
                      accept=".pdf,.dwg,.jpg,.jpeg,application/pdf,image/jpeg"
                      onChange={handleFileChange}
                    />
                    <label className="upload-trigger" htmlFor="floor-plan-upload">
                      Upload Images
                    </label>
                    <p className="upload-hint">PDF, DWG, or JPG (max 10 MB)</p>
                    {selectedFile && (
                      <div className="upload-selection" aria-live="polite">
                        {previewUrl && <img className="upload-preview" src={previewUrl} alt={`Preview of ${selectedFile.name}`} />}
                        <span className="upload-file-name">{selectedFile.name}</span>
                      </div>
                    )}
                    {uploadError && <p className="upload-error" role="alert">{uploadError}</p>}
                  </div>
                </div>
              </div>
        </section>

        <section className="projects">
          <div className="section-inner">
            <div className="section-head">
              <div className="copy">
                <h2>Projects</h2>
                <p>Your latest work and shared community projects, all in one place.</p>
              </div>
            </div>
            
            <div className="projects-grid">
              <div className="project-card group">
                <div className="preview">
                  <img src="https://roomify-mlhuk267-dfwu1i.puter.site/projects/1770803585402/rendered.png"
                      alt="Project"
                  />

                  <div className="badge">
                    <span>Community</span>
                  </div>
                </div>

                <div className="card-body">
                  <div>
                    <h3>Project Mumbai</h3>

                    <div className="meta">
                      <Clock size={12} />
                      <span>{new Date('01.01.2027').toLocaleDateString()}</span>
                      <span>By Rehan</span>
                    </div>
                  </div>
                  <div className="arrow">
                    <ArrowUpRight size={18} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
    </div>
  )
}
