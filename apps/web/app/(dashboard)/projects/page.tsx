'use client';
import { useEffect, useState, useMemo } from 'react';
import { useProjectStore } from '../../../stores/project-store';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { CreateProjectModal } from '../../../components/ui/create-project-modal';
import { ConfirmDialog } from '../../../components/ui/confirm-dialog';
import { toast } from '../../../stores/toast-store';
import { projectsApi } from '../../../lib/api-services';
import { Project } from '../../../types/api';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  ArrowRight, 
  FolderKanban, 
  Clock, 
  Search, 
  Copy, 
  Layers, 
  SlidersHorizontal,
  X
} from 'lucide-react';
import Link from 'next/link';

export default function ProjectsPage() {
  const { projects, fetchProjects, isLoading } = useProjectStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated');
  
  // Deletion modal state
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Rename modal state
  const [projectToRename, setProjectToRename] = useState<Project | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);

  // Duplicating state
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const filteredProjects = useMemo(() => {
    return projects
      .filter((p) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name);
        }
        const timeA = new Date(a.updated_at || a.created_at || 0).getTime();
        const timeB = new Date(b.updated_at || b.created_at || 0).getTime();
        return timeB - timeA;
      });
  }, [projects, searchQuery, sortBy]);

  const handleDeleteConfirm = async () => {
    if (!projectToDelete) return;
    setIsDeleting(true);
    try {
      await useProjectStore.getState().deleteProject(projectToDelete.id);
      toast.success(`Project "${projectToDelete.name}" deleted`);
      setProjectToDelete(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete project');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectToRename || !renameValue.trim()) return;
    setIsRenaming(true);
    try {
      await useProjectStore.getState().updateProject(projectToRename.id, {
        name: renameValue.trim(),
      });
      toast.success('Project renamed');
      setProjectToRename(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to rename project');
    } finally {
      setIsRenaming(false);
    }
  };

  const handleDuplicate = async (p: Project) => {
    setDuplicatingId(p.id);
    try {
      const fullProject = await projectsApi.get(p.id);
      await projectsApi.create(
        `${p.name} (Copy)`,
        p.description || '',
        fullProject.architecture || { schemaVersion: '1.0', nodes: [], edges: [], settings: {} }
      );
      await fetchProjects();
      toast.success(`Cloned "${p.name}" successfully`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to duplicate project');
    } finally {
      setDuplicatingId(null);
    }
  };

  return (
    <div className="p-8 w-full h-full overflow-y-auto bg-[#050505] text-slate-100">
      <div className="max-w-7xl mx-auto">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 border-b border-white/5 pb-8">
          <div>
            <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-1.5">
              <Layers size={14} /> Workspace Repository
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent">
              Your Architectures
            </h1>
            <p className="text-slate-400 mt-2 text-sm max-w-xl">
              Design, persist, and simulate distributed system models in your secure workspace.
            </p>
          </div>
          
          <Button 
            className="gap-2 bg-white hover:bg-slate-200 text-black text-sm font-semibold shadow-[0_0_20px_rgba(255,255,255,0.15)] rounded-full px-6 transition-all duration-300 hover:shadow-[0_0_25px_rgba(255,255,255,0.25)] h-11 self-start md:self-auto" 
            onClick={() => setIsModalOpen(true)}
          >
            <Plus size={18} /> New Project
          </Button>
        </div>

        {/* Filter & Controls Bar */}
        {projects.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
            <div className="relative flex-1 max-w-md">
              <Search size={14} className="absolute left-3.5 top-3 text-slate-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Search architectures..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-white/10 bg-[#0a0a0a] text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                <SlidersHorizontal size={13} className="text-slate-500" />
                <span>Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer"
                >
                  <option value="updated" className="bg-slate-900 text-slate-200">Recently Updated</option>
                  <option value="name" className="bg-slate-900 text-slate-200">Alphabetical</option>
                </select>
              </div>

              <span className="text-slate-500 text-[11px]">
                {filteredProjects.length} of {projects.length} projects
              </span>
            </div>
          </div>
        )}
        
        {/* Project Grid / Loading / Empty */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 bg-white/[0.02] border border-white/5 rounded-2xl animate-pulse relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.05] to-transparent translate-x-[-100%] animate-[shimmer_1.5s_infinite]" />
              </div>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-32 bg-[#0a0a0a] rounded-3xl border border-dashed border-white/10 flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-white/5 flex items-center justify-center text-slate-400 mb-6 shadow-inner">
              <FolderKanban size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-200 mb-2">No architectures yet</h3>
            <p className="text-slate-400 text-sm max-w-md mb-8">
              Create your first project from scratch or clone an industry-standard template to start simulating traffic.
            </p>
            <Button 
              onClick={() => setIsModalOpen(true)} 
              className="bg-white/10 hover:bg-white/20 text-white rounded-full px-8 py-6"
            >
              Create First Project
            </Button>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-20 bg-[#0a0a0a] rounded-2xl border border-white/5 flex flex-col items-center">
            <Search size={28} className="text-slate-600 mb-3" />
            <h4 className="text-sm font-semibold text-slate-300">No matching projects found</h4>
            <p className="text-xs text-slate-500 mt-1">Try adjusting your search query &quot;{searchQuery}&quot;</p>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setSearchQuery('')}
              className="mt-4 text-xs text-blue-400 hover:text-blue-300"
            >
              Clear filter
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProjects.map((p) => {
              const rawTime = p.updated_at || p.created_at || p.lastModified;
              const formattedDate = rawTime ? new Date(rawTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently';

              return (
                <Card 
                  key={p.id} 
                  className="group relative overflow-hidden bg-[#0a0a0a] border-white/5 hover:border-white/20 transition-all duration-500 flex flex-col justify-between h-52 rounded-2xl shadow-sm hover:shadow-2xl"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/0 via-transparent to-purple-500/0 group-hover:from-blue-500/5 group-hover:to-purple-500/5 transition-all duration-500 pointer-events-none" />
                  
                  <Link href={`/editor/${p.id}`} className="block p-5 cursor-pointer flex-1 z-10">
                    <div className="flex justify-between items-start">
                      <div className="min-w-0 flex-1 pr-2">
                        <h3 className="font-bold text-base text-slate-200 group-hover:text-white transition-colors tracking-tight truncate">
                          {p.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                          {p.description || 'No description provided.'}
                        </p>
                      </div>
                    </div>
                  </Link>

                  {/* Context Actions */}
                  <div className="px-5 py-3 border-t border-white/5 bg-black/40 flex items-center justify-between z-10 backdrop-blur-sm">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                      <Clock size={12} />
                      <span>{formattedDate}</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button 
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all duration-200"
                        title="Duplicate Project"
                        disabled={duplicatingId === p.id}
                        onClick={(e) => {
                          e.preventDefault();
                          handleDuplicate(p);
                        }}
                      >
                        <Copy size={13} className={duplicatingId === p.id ? 'animate-spin' : ''} />
                      </button>

                      <button 
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all duration-200"
                        title="Rename Project"
                        onClick={(e) => {
                          e.preventDefault();
                          setProjectToRename(p);
                          setRenameValue(p.name);
                        }}
                      >
                        <Edit3 size={13} />
                      </button>

                      <button 
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                        title="Delete Project"
                        onClick={(e) => {
                          e.preventDefault();
                          setProjectToDelete(p);
                        }}
                      >
                        <Trash2 size={13} />
                      </button>

                      <Link
                        href={`/editor/${p.id}`}
                        className="p-1.5 rounded-lg bg-white/10 text-slate-200 hover:bg-white hover:text-black transition-all duration-200 ml-0.5"
                        title="Open Editor"
                      >
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      {isModalOpen && <CreateProjectModal onClose={() => setIsModalOpen(false)} />}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!projectToDelete}
        title="Delete Architecture?"
        message={`Are you sure you want to permanently delete "${projectToDelete?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Project"
        cancelLabel="Keep Project"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setProjectToDelete(null)}
      />

      {/* Rename Dialog */}
      {projectToRename && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="text-sm font-bold text-slate-100 mb-1">Rename Architecture</h3>
            <p className="text-xs text-slate-500 mb-4">Enter a new name for this workspace</p>
            <form onSubmit={handleRenameSubmit}>
              <Input
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                placeholder="Project name"
                autoFocus
                className="bg-black/60 border-white/10 text-xs h-9 text-slate-100 mb-4"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setProjectToRename(null)}
                  disabled={isRenaming}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isRenaming || !renameValue.trim()}
                  isLoading={isRenaming}
                  className="bg-white text-black hover:bg-slate-200 text-xs min-w-[70px]"
                >
                  Save
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}