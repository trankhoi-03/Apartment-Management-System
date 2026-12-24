import preview from '../../../../.storybook/preview';
import { Skeleton } from './index';
import { Card } from '../Card';
const meta=preview.meta({title:'Components/Status & Messages/Skeleton',component:Skeleton,tags:['autodocs']});
export const Loading=meta.story({render:()=><Card aria-label="Đang tải" aria-busy="true"><div style={{display:'grid',gap:8}}><Skeleton width="60%" height={20}/><Skeleton height={36}/><Skeleton width="40%"/></div></Card>});
