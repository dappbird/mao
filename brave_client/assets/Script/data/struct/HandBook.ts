import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**图鉴属性枚举*/
export const enum E_HandBook {
	/**图鉴状态*/
	STATUS = 0,
	/**枚举数量*/
	EnumCount = 1
}


/**图鉴*/
export class HandBook {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_HAND_BOOK_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_HAND_BOOK_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: HandBook[] = [];

	/**创建入口*/
	public static create(json?: string): HandBook {
		const c = this.POOL.pop() || new HandBook();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**图鉴状态 (uint32, uint8)*/
	protected _status: HashMap<number, number> = null;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (HandBook.POOL.indexOf(this) === -1) {
			HandBook.POOL.push(this);
		}
	}

	/**设置图鉴状态*/
	public putStatus(k: number, v: number): number {
		const ov = this._status.put(k, v);
		return ov || 0;
	}


	/**获取图鉴状态*/
	public getStatus(k: number) {
		return this._status.get(k) || 0;
	}


	/**删除图鉴状态*/
	public removeStatus(k: number): number {
		const ov = this._status.remove(k);
		return ov || 0;
	}


	/**获取图鉴状态映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getStatusKeys(): number[] {
		return this._status.getKeys();
	}


	/**获取图鉴状态映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getStatusValues(): number[] {
		return this._status.getValues();
	}


	/**清空图鉴状态映射表*/
	public clearStatusMap(): void {
		this._status.clear();
	}



	/**通过枚举获取值*/
	public getV(k: E_HandBook): any {
		switch (k) {
			case E_HandBook.STATUS: return this._status;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_HandBook, v: any): void {
		switch (k) {
			case E_HandBook.STATUS: this._status = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//图鉴状态
		if (this._status) {
			this._status.clear();
		}
		else {
			this._status = new HashMap<number, number>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._status.size() > 0) {
			const ks = this._status.getKeys();
			const vs = this._status.getValues();
			json.status = [ks, vs];
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.status) {
			const ks: number[] = json.status[0];
			const vs: number[] = json.status[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._status.setKeyAndValueList(ks, vs);
			}
			else if (json.status.getKeys && json.status.getValues) {	//结构体
				const ks2 = json.status.getKeys();
				const vs2 = json.status.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._status.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		//图鉴状态
		{
			const ks = this._status.getKeys();
			const vs = this._status.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeUint8(vs[i]);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		//图鉴状态
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readUint8();
				this._status.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): HandBook {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = HandBook.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = HandBook.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];

			//图鉴状态
			if (idx === E_HandBook.STATUS) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putStatus(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			console.error('[Struct Data] can not find enum in HandBook with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: HandBook): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		//图鉴状态
		{
			const idx = E_HandBook.STATUS;
			const ks1 = this._status.getKeys();
			const ks2 = other._status.getKeys();
			const vs1 = this._status.getValues();
			const vs2 = other._status.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getStatus(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getStatus(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(HandBook.TOTAL_EVENT_ID, this.getV(0));
	}

}
