

/**
 * 双向循环链表元素
 */
export class DoubleLinkedNode<T> {
    /**数据 */
    public data: T = null;
    /**前一个 */
    public prev: DoubleLinkedNode<T> = this;
    /**后一个 */
    public next: DoubleLinkedNode<T> = this;


    /**空 */
    public isEmpty(): boolean {
        return this.next === this;
    }

    /** 释放*/
    public destroy(): void {
        this.removeSelf();
        if (this.data) {
            if ((this.data as any).destroy) {
                (this.data as any).destroy();
            }
            this.data = null;
        }
    }


    /**移除自己 */
    public removeSelf(): boolean {
        if (this.prev && this.next) {
            this.prev.next = this.next;
            this.next.prev = this.prev;
            this.prev = null;
            this.next = null;
            return true;
        }
        return false;
    }


    /**
     * 添加到元素之前
     * @param v 
     */
    public addPrev(v: DoubleLinkedNode<T>): this {
        v.prev = this.prev;
        v.next = this;
        this.prev.next = v;
        this.prev = v;
        return this;
    }


    /**
     * 移除前一个
     */
    public removePrev(): DoubleLinkedNode<T> {
        if (this.prev === this) {
            return null;
        }
        const prev = this.prev;
        prev.removeSelf();
        return prev;
    }


    /**
     * 添加到之后
     * @param pos 
     * @param next 
     * @returns 
     */
    public addNext(v: DoubleLinkedNode<T>): this {
        v.prev = this;
        v.next = this.next;
        this.next.prev = v;
        this.next = v;
        return this;
    }


    /**
    * 移除后一个
    */
    public removeNext(): DoubleLinkedNode<T> {
        if (this.next === this) {
            return null;
        }
        const next = this.next;
        next.removeSelf();
        return next;
    }
}
