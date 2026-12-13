import ServiceItem from '../models/ServiceItem.js';

/**
 * @desc    Get service items (active by default; ?all=true returns all for admin)
 * @route   GET /api/items
 * @access  Public
 */
export const getItems = async (req, res, next) => {
  try {
    const filter = req.query.all === 'true' ? {} : { isActive: true };
    const items = await ServiceItem.find(filter).sort({ name: 1 });

    res.json({
      success: true,
      message: 'Service items fetched',
      data: items,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Create a new service item
 * @route   POST /api/items
 * @access  Private (Admin)
 */
export const createItem = async (req, res, next) => {
  try {
    const { name, icon, image, description, isActive } = req.body;
    const item = await ServiceItem.create({
      name,
      icon: icon || 'wrench',
      image: image || '',
      description: description || '',
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({
      success: true,
      message: 'Service item created',
      data: item,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update a service item
 * @route   PUT /api/items/:id
 * @access  Private (Admin)
 */
export const updateItem = async (req, res, next) => {
  try {
    const { name, icon, image, description, isActive } = req.body;
    const updates = {};

    if (name !== undefined) updates.name = name;
    if (icon !== undefined) updates.icon = icon;
    if (image !== undefined) updates.image = image;
    if (description !== undefined) updates.description = description;
    if (isActive !== undefined) updates.isActive = Boolean(isActive);

    const item = await ServiceItem.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Service item not found',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Service item updated',
      data: item,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a service item
 * @route   DELETE /api/items/:id
 * @access  Private (Admin)
 */
export const deleteItem = async (req, res, next) => {
  try {
    const item = await ServiceItem.findByIdAndDelete(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Service item not found',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Service item deleted',
      data: null,
    });
  } catch (err) {
    next(err);
  }
};
