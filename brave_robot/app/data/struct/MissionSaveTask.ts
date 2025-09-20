import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**统计类型任务属性枚举*/
export const enum E_MissionSaveTask {
	/**开始时间*/
	TIME = 0,
	/**累计数量*/
	COUNT = 1,
	/**枚举数量*/
	EnumCount = 2
}


/**统计类型任务*/
export class MissionSaveTask {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_MISSION_SAVE_TASK_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_MISSION_SAVE_TASK_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: MissionSaveTask[] = [];

	/**创建入口*/
	public static create(json?: string): MissionSaveTask {
		const c = this.POOL.pop() || new MissionSaveTask();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**开始时间 (long)*/
	protected _time: number;
	/**累计数量 (uint32, long)*/
	protected _count: HashMap<number, number> = null;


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
		if (MissionSaveTask.POOL.indexOf(this) === -1) {
			MissionSaveTask.POOL.push(this);
		}
	}

	/**开始时间*/
	public get time() {
		return this._time;
	}


	/**开始时间*/
	public set time(v: number) {
		this._time = v;
	}


	/**设置累计数量*/
	public putCount(k: number, v: number): number {
		const ov = this._count.put(k, v);
		return ov || 0;
	}


	/**获取累计数量*/
	public getCount(k: number) {
		return this._count.get(k) || 0;
	}


	/**删除累计数量*/
	public removeCount(k: number): number {
		const ov = this._count.remove(k);
		return ov || 0;
	}


	/**获取累计数量映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getCountKeys(): number[] {
		return this._count.getKeys();
	}


	/**获取累计数量映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getCountValues(): number[] {
		return this._count.getValues();
	}


	/**清空累计数量映射表*/
	public clearCountMap(): void {
		this._count.clear();
	}



	/**通过枚举获取值*/
	public getV(k: E_MissionSaveTask): any {
		switch (k) {
			case E_MissionSaveTask.TIME: return this._time;
			case E_MissionSaveTask.COUNT: return this._count;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_MissionSaveTask, v: any): void {
		switch (k) {
			case E_MissionSaveTask.TIME: this._time = v; break;
			case E_MissionSaveTask.COUNT: this._count = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//开始时间
		this._time = 0;
		//累计数量
		if (this._count) {
			this._count.clear();
		}
		else {
			this._count = new HashMap<number, number>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._time) {
			json.time = this._time;
		}
		if (this._count.size() > 0) {
			const ks = this._count.getKeys();
			const vs = this._count.getValues();
			json.count = [ks, vs];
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
		if (json.time) {
			this._time = json.time;
		}
		if (json.count) {
			const ks: number[] = json.count[0];
			const vs: number[] = json.count[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._count.setKeyAndValueList(ks, vs);
			}
			else if (json.count.getKeys && json.count.getValues) {	//结构体
				const ks2 = json.count.getKeys();
				const vs2 = json.count.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._count.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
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
		byte.writeLongNumber(this._time);
		//累计数量
		{
			const ks = this._count.getKeys();
			const vs = this._count.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeLongNumber(vs[i]);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._time = byte.readLongNumber();
		//累计数量
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readLongNumber();
				this._count.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): MissionSaveTask {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = MissionSaveTask.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = MissionSaveTask.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//开始时间
			if (idx === E_MissionSaveTask.TIME) {
				const oldv = this._time;
				this._time = us[i + 1];
				IAsync.dispatch(eventID, idx, this._time, oldv);
				i += 2;
				continue;
			}

			//累计数量
			if (idx === E_MissionSaveTask.COUNT) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putCount(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			console.error('[Struct Data] can not find enum in MissionSaveTask with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: MissionSaveTask): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._time !== other._time) {
			updates.push(E_MissionSaveTask.TIME, this._time);
		}

		//累计数量
		{
			const idx = E_MissionSaveTask.COUNT;
			const ks1 = this._count.getKeys();
			const ks2 = other._count.getKeys();
			const vs1 = this._count.getValues();
			const vs2 = other._count.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getCount(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getCount(k);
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
		IAsync.dispatch(MissionSaveTask.TOTAL_EVENT_ID, this.getV(0));
	}

}
