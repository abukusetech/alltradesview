import { FileText } from 'lucide-react';
import type { ChangeEvent } from 'react';
import type { AttachmentRole, TradeAttachment } from '../lib/trading/attachments';
type Props = {
  files:File[];onFilesChange:(files:File[])=>void;
  role:AttachmentRole;onRoleChange:(role:AttachmentRole)=>void;
  caption:string;onCaptionChange:(caption:string)=>void;
  existing:TradeAttachment[];
  onDeleteExisting:(item:TradeAttachment)=>void;
  onUpdateExisting:(item:TradeAttachment,changes:Pick<TradeAttachment,'role'|'caption'|'sort_order'>)=>void;
};
const supported=['image/jpeg','image/png','image/webp','application/pdf'];
export default function TradeGallery({files,onFilesChange,role,onRoleChange,caption,onCaptionChange,existing,onDeleteExisting,onUpdateExisting}:Props){
  const handleFiles=(event:ChangeEvent<HTMLInputElement>)=>{
    const next=Array.from(event.target.files||[]);
    const valid=next.filter(file=>supported.includes(file.type)&&file.size<=10*1024*1024);
    onFilesChange([...files,...valid].slice(0,12));
    event.target.value='';
  };
  return <section className="trade-gallery-editor full-field">
    <div className="panel-header"><div><h3>Trade evidence gallery</h3><p>Attach up to 12 private chart files. JPG, PNG, WebP or PDF, maximum 10 MB each.</p></div></div>
    {existing.length>0&&<div className="trade-gallery-existing">{existing.slice().sort((a,b)=>(a.sort_order??0)-(b.sort_order??0)).map((item,index)=><article key={item.id}>
      {item.signed_url&&(item.content_type==='application/pdf'?<a className="trade-gallery-document-preview" href={item.signed_url} target="_blank" rel="noreferrer"><FileText size={28}/><span>Open PDF</span></a>:<a href={item.signed_url} target="_blank" rel="noreferrer"><img src={item.signed_url} alt={item.caption||item.file_name}/></a>)}
      <div className="trade-gallery-existing-copy"><b>{item.file_name}</b>
        <label>Stage<select value={(item.role||'annotated') as AttachmentRole} onChange={event=>onUpdateExisting(item,{role:event.target.value as AttachmentRole,caption:item.caption,sort_order:item.sort_order??0})}><option value="annotated">General</option><option value="pre-entry">Pre-entry</option><option value="entry">Entry</option><option value="management">Management</option><option value="exit">Exit</option><option value="post-trade">Post-trade</option></select></label>
        <label>Caption<input defaultValue={item.caption||''} maxLength={180} onBlur={event=>{if(event.target.value!==(item.caption||''))onUpdateExisting(item,{role:item.role,caption:event.target.value,sort_order:item.sort_order});}}/></label>
        <div className="row-actions"><button type="button" className="text-button" disabled={index===0} onClick={()=>onUpdateExisting(item,{role:(item.role||'annotated') as AttachmentRole,caption:item.caption,sort_order:(item.sort_order??0)-100})}>Move up</button><button type="button" className="text-button" onClick={()=>onDeleteExisting(item)}>Delete</button></div>
      </div>
    </article>)}</div>}
    <div className="form-grid">
      <label>Attachment stage<select value={role} onChange={event=>onRoleChange(event.target.value as AttachmentRole)}><option value="annotated">General</option><option value="pre-entry">Pre-entry</option><option value="entry">Entry</option><option value="management">Management</option><option value="exit">Exit</option><option value="post-trade">Post-trade</option></select></label>
      <label>Caption<input value={caption} onChange={event=>onCaptionChange(event.target.value)} maxLength={180} placeholder="e.g. H1 demand zone before entry"/></label>
      <label className="full-field">Choose chart files<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple onChange={handleFiles}/></label>
    </div>
    {files.length>0&&<div className="trade-gallery-selected">{files.map((file,index)=><div key={file.name+file.lastModified+index}><span>{file.name}</span><button type="button" className="text-button" onClick={()=>onFilesChange(files.filter((_,i)=>i!==index))}>Remove</button></div>)}</div>}
    <small className="form-hint">Files upload privately when you save the trade. Unsupported or oversized files are skipped.</small>
  </section>;
}
