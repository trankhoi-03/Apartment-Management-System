import preview from '../../../../.storybook/preview';
import { EmptyState } from './index';
import { Card } from '../Card';
const meta=preview.meta({title:'Components/Status & Messages/Empty State',component:EmptyState,tags:['autodocs']});
export const Default=meta.story({render:()=><Card><EmptyState title="Chưa có nhà trong phạm vi quản lý">Số liệu xuất hiện khi có nhà được liên kết.</EmptyState></Card>});
