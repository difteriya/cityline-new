import type {PreviewEntry} from './cms-preview';
export type PreviewPublication = PreviewEntry & {revisionId:string};
export async function readPreviewEntries(fetcher:typeof fetch=fetch):Promise<PreviewPublication[]> {
  const entries:PreviewPublication[]=[];
  let offset:number|null=0;
  for(let batch=0;offset!==null&&batch<100;batch++){
    const response=await fetcher('/api/v1/public/entries?offset='+offset);
    if(!response.ok)throw Error('Published preview unavailable');
    const result=await response.json() as {items:PreviewPublication[];nextOffset:number|null};
    if(!Array.isArray(result.items))throw Error('Invalid preview response');
    entries.push(...result.items);
    if(result.nextOffset!==null&&(!Number.isInteger(result.nextOffset)||result.nextOffset<=offset))throw Error('Invalid preview pagination');
    offset=result.nextOffset;
  }
  if(offset!==null)throw Error('Preview pagination limit');
  return entries;
}
