/**
 * 事件类型
 */
export abstract class NetEvent {
    /** 定义 error 事件对象的 type 属性值。*/
    public static readonly ERROR = "net_error";
    /** 定义 complete 事件对象的 type 属性值。*/
    public static readonly COMPLETE = "net_complete";
    /** 定义 progress 事件对象的 type 属性值。*/
    public static readonly PROGRESS = "net_progress";
    /** 定义 message 事件对象的 type 属性值。*/
    public static readonly MESSAGE = "net_message";
    /** 定义 open 事件对象的 type 属性值。*/
    public static readonly OPEN = "net_open";
    /** 定义 close 事件对象的 type 属性值。*/
    public static readonly CLOSE = "net_close";
}