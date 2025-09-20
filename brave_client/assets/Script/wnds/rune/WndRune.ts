import { Wnd } from "../../api/nodes/wnd/Wnd";
import { SuspendTip } from "../com/SuspendTip";


/**符文界面 */
export class WndRune extends Wnd {

    protected constructor() {
        super();
        //    this.fullScreen = true;
    }

    public init() {
        SuspendTip.add('符文界面缺失');
        this.close();
    }

}
