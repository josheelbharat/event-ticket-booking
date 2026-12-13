import { ToObjectOptions } from 'mongoose';

/** Sends "id" instead of Mongo's "_id" and hides the internal "__v" field. */
export const toJSONOptions: ToObjectOptions = {
  versionKey: false,
  transform: (_doc, ret) => {
    const { _id, ...rest } = ret;
    return { id: String(_id), ...rest };
  },
};
